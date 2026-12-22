# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Một service backend có vài chục tới vài trăm object sống suốt đời process: controller, service, repository, MyBatis mapper, `DataSource`, Kafka producer, Redis client, `ObjectMapper`, scheduler. Chúng phụ thuộc nhau thành một graph. Câu hỏi của bài này: **ai** tạo các object đó, theo thứ tự nào, nối chúng với nhau thế nào, và ai đóng chúng khi app tắt.

**Không có container.** Mỗi class tự `new` dependency của nó, hoặc một hàm `main` dài tự dựng cả graph. Ba hậu quả:

- Class gắn chặt vào implementation: muốn thay `VnpayClient` bằng fake khi test, hay bằng client khác ở staging, phải sửa code.
- Việc cắt ngang (transaction, metrics, retry, audit) phải tự bọc bằng tay quanh từng object.
- Thứ tự khởi tạo và đóng resource (connection pool, consumer, thread pool) phải tự quản; sai thứ tự là lỗi lúc tắt app.

**Inversion of Control.** IoC đảo quyền điều khiển: code ứng dụng không tự tạo và nối dependency mà chỉ khai báo mình cần gì; một **container** đọc khai báo đó, tạo object, nối chúng và quản lý vòng đời. Tài liệu Spring gọi dependency injection là "a specialized form of IoC": object chỉ khai báo dependency qua tham số constructor, tham số factory method hay property, và container inject chúng lúc tạo bean.

Thuật ngữ dùng suốt bài:

| Thuật ngữ | Nghĩa |
| --- | --- |
| bean | Object do container tạo, nối và quản lý vòng đời |
| configuration metadata | Mô tả các bean: annotation (`@Component`, `@Bean`), class `@Configuration`, XML, hay code đăng ký trực tiếp |
| `BeanDefinition` | Bản mô tả một bean bên trong container: class hoặc factory method, scope, dependency, `lazy`, `primary`, init/destroy method |
| `BeanFactory` | Interface gốc của container: trả bean theo tên hoặc type, tạo bean khi cần |
| `ApplicationContext` | `BeanFactory` cộng thêm: tự đăng ký post-processor, event, `Environment` và profile, `MessageSource`, nạp resource, lifecycle |
| `BeanFactoryPostProcessor` (BFPP) | Điểm mở rộng chạy trên các **`BeanDefinition`**, trước khi bean thường nào được tạo |
| `BeanPostProcessor` (BPP) | Điểm mở rộng chạy trên từng **instance**, quanh bước init của bean |
| `FactoryBean<T>` | Bean là một factory: tên của nó trả về sản phẩm `T`, còn `&tên` trả về chính factory |
| refresh | Quá trình dựng container: nạp definition, chạy post-processor, tạo singleton, phát event |

### `BeanFactory` và `ApplicationContext`

Bảng "Feature Matrix" trong mục The `BeanFactory` API của tài liệu Spring:

| Tính năng | `BeanFactory` | `ApplicationContext` |
| --- | --- | --- |
| Tạo bean và wiring | Có | Có |
| Quản lý lifecycle tích hợp | Không | Có |
| Tự đăng ký `BeanPostProcessor` | Không | Có |
| Tự đăng ký `BeanFactoryPostProcessor` | Không | Có |
| `MessageSource` cho i18n | Không | Có |
| Publish `ApplicationEvent` | Không | Có |

Hai cái không phải hai container tách rời. Mọi context dựa trên annotation (`GenericApplicationContext` và các subclass) giữ bên trong đúng một `DefaultListableBeanFactory`: factory giữ `BeanDefinition` và tạo bean, context điều phối refresh, event và lifecycle. Dùng `BeanFactory` trần nghĩa là tự gọi `addBeanPostProcessor`; quên bước đó thì `@Autowired`, `@PostConstruct`, `@Transactional` đều im lặng không chạy. Ứng dụng gần như không bao giờ cần `BeanFactory` trần.

Spring Boot chọn class context theo loại app. Chạy thử trên Boot 4.0.5: app không có web dùng `org.springframework.context.annotation.AnnotationConfigApplicationContext`, app Spring MVC dùng `org.springframework.boot.web.server.servlet.context.AnnotationConfigServletWebServerApplicationContext`.

## Cơ chế hoạt động {#mechanism}

### Ba tầng: metadata, definition, instance

```text
configuration metadata          BeanDefinitionRegistry              singleton cache
(@Component, @Bean,       --->  (DefaultListableBeanFactory)  --->  (singletonObjects)
 @Import, auto-config)          tên -> BeanDefinition               tên -> instance
                                class / factory method, scope,
                                dependency, lazy, primary...
        đọc bởi                         sửa bởi                         xử lý bởi
ConfigurationClassPostProcessor   BeanFactoryPostProcessor           BeanPostProcessor
```

Container làm việc với `BeanDefinition`, không làm việc thẳng với class. Hệ quả: một class có thể thành hai bean (hai `@Bean` method cùng trả `DataSource`), một bean có thể không có class cụ thể lúc khai báo (factory method, `FactoryBean`), và mọi quyết định "có bean này không, scope gì, lazy không" đều có thể sửa trước khi có instance nào.

### `refresh()`: các bước theo thứ tự

Tên các bước dưới đây là tên method trong `AbstractApplicationContext` (đọc bằng `javap` trên Spring Framework 7.0.6):

```text
SpringApplication.run()
 ├─ chuẩn bị Environment, tạo ApplicationContext, nạp source class
 └─ context.refresh()
     1. prepareRefresh                  initPropertySources, validateRequiredProperties
     2. obtainFreshBeanFactory          lấy DefaultListableBeanFactory
     3. prepareBeanFactory              bean hạ tầng: Environment, ApplicationContextAwareProcessor...
     4. postProcessBeanFactory          hook cho subclass (web context đăng ký scope request, session)
     5. invokeBeanFactoryPostProcessors ConfigurationClassPostProcessor đọc @Configuration,
                                        @ComponentScan, @Import, @Bean, auto-configuration
                                        -> đủ BeanDefinition; rồi các BFPP khác sửa chúng
     6. registerBeanPostProcessors      tạo và xếp các BPP
     7. initMessageSource, initApplicationEventMulticaster
     8. onRefresh                       Boot web: tạo embedded web server
     9. registerListeners
    10. finishBeanFactoryInitialization tạo mọi singleton không lazy
    11. finishRefresh                   start các SmartLifecycle, publish ContextRefreshedEvent
 ├─ ApplicationStartedEvent
 ├─ ApplicationRunner, CommandLineRunner
 └─ ApplicationReadyEvent
```

Chương trình nhỏ sau in từng mốc. `OrderService` cần `OrderRepository`; một BFPP và một BPP được khai báo bằng `static @Bean`; một component nghe event và chạy `ApplicationRunner` (bỏ import):

```java
@SpringBootApplication
public class RefreshOrderApp {
    static final AtomicInteger STEP = new AtomicInteger();
    static void log(String message) { System.out.println(STEP.incrementAndGet() + ". " + message); }

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(RefreshOrderApp.class);
        app.setBannerMode(Banner.Mode.OFF);
        app.setLogStartupInfo(false);
        app.run(args).close();
    }

    @Bean // static: the container calls it without creating RefreshOrderApp first
    static BeanFactoryPostProcessor definitionInspector() {
        return beanFactory -> log("BFPP: " + beanFactory.getBeanDefinitionCount()
                + " bean definitions, orderService instance exists = "
                + beanFactory.containsSingleton("orderService")
                + ", scope = '" + beanFactory.getBeanDefinition("orderService").getScope() + "'");
    }

    @Bean
    static BeanPostProcessor tracer() {
        return new BeanPostProcessor() {
            @Override public Object postProcessBeforeInitialization(Object bean, String name) {
                if (name.startsWith("order")) log("BPP before init: " + name);
                return bean;
            }
            @Override public Object postProcessAfterInitialization(Object bean, String name) {
                if (name.startsWith("order")) log("BPP after init:  " + name);
                return bean;
            }
        };
    }
}

@Repository
class OrderRepository {
    OrderRepository() { RefreshOrderApp.log("constructor OrderRepository"); }
}

@Service
class OrderService {
    OrderService(OrderRepository repository) { RefreshOrderApp.log("constructor OrderService(OrderRepository)"); }
    @PostConstruct void init() { RefreshOrderApp.log("@PostConstruct OrderService"); }
}

@Component
class StartupEvents implements ApplicationRunner {
    @EventListener(ContextRefreshedEvent.class) void refreshed() { RefreshOrderApp.log("ContextRefreshedEvent"); }
    @Override public void run(ApplicationArguments args) { RefreshOrderApp.log("ApplicationRunner.run"); }
    @EventListener(ApplicationReadyEvent.class) void ready() { RefreshOrderApp.log("ApplicationReadyEvent"); }
}
```

Output thật (Spring Boot 4.0.5, Spring Framework 7.0.6, JDK 17):

```text
1. BFPP: 53 bean definitions, orderService instance exists = false, scope = 'singleton'
2. constructor OrderRepository
3. BPP before init: orderRepository
4. BPP after init:  orderRepository
5. constructor OrderService(OrderRepository)
6. BPP before init: orderService
7. @PostConstruct OrderService
8. BPP after init:  orderService
9. ContextRefreshedEvent
10. ApplicationRunner.run
11. ApplicationReadyEvent
```

Đọc output:

- Dòng 1: lúc BFPP chạy đã có đủ 53 definition (của app và của các auto-configuration), nhưng **chưa có instance nào**. BFPP đọc và sửa được definition (đổi scope, đặt lazy, thay giá trị), không được đụng tới bean.
- Dòng 2–5: container tạo `OrderRepository` **trọn vẹn** trước, rồi mới gọi constructor của `OrderService`. Dependency luôn được khởi tạo xong trước khi được inject (trừ trường hợp circular dependency, xem bài Dependency Injection).
- Dòng 6–8: mỗi bean đi qua `postProcessBeforeInitialization` của mọi BPP, rồi các init callback, rồi `postProcessAfterInitialization`. `@PostConstruct` (dòng 7) do một BPP có sẵn là `CommonAnnotationBeanPostProcessor` gọi trong pha "before init". Nó chạy **sau** tracer vì `registerBeanPostProcessors` đưa các BPP nội bộ (loại `MergedBeanDefinitionPostProcessor`) xuống cuối chuỗi (thấy trong bytecode của `PostProcessorRegistrationDelegate`).
- Dòng 9–11: event của Spring Framework, rồi runner, rồi event "ready" của Boot. Đây là thứ tự cố định: việc cần mọi bean đã sẵn sàng nên làm từ dòng 9 trở đi, không làm trong `@PostConstruct`.

### `BeanFactoryPostProcessor` và `BeanPostProcessor`

| | `BeanFactoryPostProcessor` | `BeanPostProcessor` |
| --- | --- | --- |
| Làm việc trên | `BeanDefinition` (bản thiết kế) | Instance của từng bean |
| Chạy lúc nào | Bước 5 của refresh, một lần | Mỗi lần một bean được tạo, quanh init callback |
| Trả về | Không trả gì; sửa registry | Bean, hoặc một object **khác** thay cho bean (proxy) |
| Ví dụ trong Spring | `ConfigurationClassPostProcessor`, `PropertySourcesPlaceholderConfigurer` (thay `${...}`) | `AutowiredAnnotationBeanPostProcessor` (`@Autowired`, `@Value`), `CommonAnnotationBeanPostProcessor` (`@PostConstruct`, `@PreDestroy`), auto-proxy creator (`@Transactional`, `@Cacheable`, aspect), `AsyncAnnotationBeanPostProcessor` (`@Async`) |
| Ví dụ ngoài Spring | MyBatis `MapperScannerConfigurer`: mỗi mapper interface thành một definition kiểu `MapperFactoryBean` | Annotation nội bộ tự viết: `@Audited`, `@Timed` |

`BeanDefinitionRegistryPostProcessor` là một BFPP chạy trước các BFPP khác và được **thêm** definition. `ConfigurationClassPostProcessor` chính là một registry post-processor: nhờ nó mà `@ComponentScan`, `@Import` và auto-configuration tồn tại.

"Vì sao `@Transactional` chạy được" có câu trả lời ở hàng "Trả về": trong `postProcessAfterInitialization`, auto-proxy creator thấy bean có method khớp advice (transaction, cache...) và trả về một **proxy** bọc bean. Container lưu proxy đó vào singleton cache; mọi bean khác được inject proxy, không phải object gốc.

### Thứ tự đăng ký BPP và hệ quả

`registerBeanPostProcessors` chia BPP thành nhóm. Trong mỗi nhóm, container **tạo hết** các BPP của nhóm rồi mới đăng ký cả nhóm:

```text
1. PriorityOrdered  (AutowiredAnnotation..., CommonAnnotation...)  tạo cả nhóm -> đăng ký
2. Ordered          (auto-proxy creator, AsyncAnnotation...)       tạo cả nhóm -> đăng ký
3. còn lại          (đa số BPP tự viết)                            tạo cả nhóm -> đăng ký
4. BPP nội bộ (MergedBeanDefinitionPostProcessor) đăng ký lại ở cuối chuỗi
```

Tài liệu Spring (mục "BeanPostProcessor instances and early initialization") nói rõ: mọi BPP **và các bean chúng tham chiếu trực tiếp** được tạo ở pha đặc biệt này, nên không đủ điều kiện để mọi BPP xử lý. Bean bị tạo sớm sẽ có log WARN:

```text
Bean 'someBean' of type [org.example.SomeType] is not eligible for getting processed by
all BeanPostProcessors (for example: not eligible for auto-proxying).
```

Hệ quả cụ thể: nếu một BPP tự viết inject một service có `@Transactional` hay `@Async`, service đó có thể được tạo **trước** khi auto-proxy creator hay `AsyncAnnotationBeanPostProcessor` được đăng ký, nên nó là object trần: annotation không có tác dụng và không ai báo lỗi. Phần Ví dụ thực tế chạy đúng tình huống này.

### `@Configuration`: full mode và lite mode

Trong class `@Configuration` (mặc định `proxyBeanMethods = true`), Spring tạo một subclass bằng CGLIB; method `@Bean` bị override để **hỏi container trước**, nên gọi `pool()` từ một `@Bean` khác trả về đúng singleton. Với `@Configuration(proxyBeanMethods = false)`, hoặc `@Bean` trong `@Component` thường, tài liệu gọi là "lite mode": không có subclass, lời gọi `pool()` chỉ là lời gọi Java bình thường.

```java
class ConnectionPool {
    static final AtomicInteger CREATED = new AtomicInteger();
    final String owner;
    ConnectionPool(String owner) { this.owner = owner; CREATED.incrementAndGet(); }
}

record Repo(ConnectionPool pool) {}

@Configuration // proxyBeanMethods = true by default: "full" mode
class FullConfig {
    @Bean ConnectionPool fullPool() { return new ConnectionPool("full"); }
    @Bean Repo fullOrders() { return new Repo(fullPool()); }
    @Bean Repo fullInvoices() { return new Repo(fullPool()); }
}

@Configuration(proxyBeanMethods = false) // "lite" mode
class LiteConfig {
    @Bean ConnectionPool litePool() { return new ConnectionPool("lite"); }
    @Bean Repo liteOrders() { return new Repo(litePool()); }
    @Bean Repo liteInvoices() { return new Repo(litePool()); }
}
```

Chạy với `new AnnotationConfigApplicationContext(FullConfig.class, LiteConfig.class)` và in kết quả:

```text
FullConfig class: FullConfig$$SpringCGLIB$$0
LiteConfig class: LiteConfig
full: same pool = true
lite: same pool = false
ConnectionPool constructor calls: 4
```

Bốn lần gọi constructor: một ở full mode, ba ở lite mode (bean `litePool` và hai lời gọi trực tiếp). Nếu `ConnectionPool` là `HikariDataSource` thật thì đó là ba connection pool. Cách viết đúng cho lite mode: nhận dependency qua **tham số** của `@Bean` method (`@Bean Repo liteOrders(ConnectionPool litePool)`), container sẽ inject singleton. Spring Boot viết mọi auto-configuration ở lite mode theo cách này: không cần tạo subclass CGLIB lúc khởi động, và class được phép `final` (tài liệu Boot viết ví dụ `public final class MyAutoConfiguration`).

### Spring Boot thêm gì quanh container

- **Chọn và dựng context**, nạp `Environment` từ mọi nguồn cấu hình trước khi refresh.
- **Auto-configuration**: một `DeferredImportSelector` thêm definition sau cấu hình của bạn (bài Auto-configuration).
- **Event riêng**, theo thứ tự trong mục SpringApplication của tài liệu Boot: `ApplicationStartingEvent`, `ApplicationEnvironmentPreparedEvent`, `ApplicationContextInitializedEvent`, `ApplicationPreparedEvent`, (refresh, trong đó có `ContextRefreshedEvent`), `ApplicationStartedEvent`, `AvailabilityChangeEvent` (`LivenessState.CORRECT`), runner, `ApplicationReadyEvent`, `AvailabilityChangeEvent` (`ReadinessState.ACCEPTING_TRAFFIC`). Lỗi khởi động thì `ApplicationFailedEvent`.
- **Failure analyzer**: biến exception lúc khởi động thành khối "APPLICATION FAILED TO START" có Description và Action.
- **Chặn bean overriding**: Spring Framework mặc định cho phép một definition đè definition cùng tên (chỉ log INFO, và tài liệu nói tính năng này sẽ bị deprecate); Boot tắt nó. Hai `@Bean String restClient()` ở hai class config cho ra:

```text
The bean 'restClient', defined in class path resource [ioc/override/ShippingClients.class], could not be registered. A bean with that name has already been defined in class path resource [ioc/override/PaymentClients.class] and overriding is disabled.

Action:

Consider renaming one of the beans or enabling overriding by setting spring.main.allow-bean-definition-overriding=true
```

Spring Framework 7 còn có `BeanRegistrar`: một class được `@Import`, nhận `BeanRegistry` và `Environment`, đăng ký bean bằng code thường (`if`, vòng `for`). Đây là cách mới, rõ ràng hơn `BeanDefinitionRegistryPostProcessor`, khi số bean phụ thuộc vào cấu hình (mỗi tenant một client chẳng hạn).

## Khi nào dùng, khi nào không {#when}

**Nên là bean:** object sống lâu và dùng chung (service, repository, client HTTP, `DataSource`, producer), object cần proxy (transaction, cache, async, security), object cần lifecycle (start/stop, đóng resource), và object có nhiều implementation chọn theo cấu hình hay profile.

**Không nên là bean:** entity, DTO, value object, request/response, object chỉ sống trong một lời gọi (dùng `new`); hàm tiện ích không trạng thái (`static`); object được tạo hàng triệu lần trên hot path; thư viện thuần muốn dùng được cả ngoài Spring (thư viện cung cấp class thường, phần Spring nằm trong module auto-configuration riêng).

Chọn điểm mở rộng cho đúng việc:

| Việc cần làm | Dùng | Không dùng |
| --- | --- | --- |
| Đăng ký vài bean có điều kiện | `@Bean` + `@Conditional...`, `@Profile` | BFPP tự viết |
| Đăng ký số bean phụ thuộc cấu hình | `BeanRegistrar` (Framework 7), `ImportBeanDefinitionRegistrar` | `context.registerBean` sau refresh |
| Sửa definition có sẵn (lazy, scope, placeholder) | `BeanFactoryPostProcessor` khai báo `static` | `@PostConstruct` |
| Bọc bean bằng proxy theo annotation | `BeanPostProcessor` (hoặc aspect) không phụ thuộc bean nghiệp vụ | Sửa bean trong `@PostConstruct` của bean khác |
| Object tạo phức tạp, cần factory | `FactoryBean<T>` hoặc `@Bean` method | Static factory gọi `getBean` |
| Làm việc sau khi mọi singleton xong | `SmartInitializingSingleton`, `ApplicationReadyEvent`, `SmartLifecycle` | `@PostConstruct` gọi sang bean khác |

## Đánh đổi và giới hạn {#tradeoffs}

- **Thời gian khởi động và bộ nhớ.** Container scan classpath, đọc annotation, dùng reflection, sinh class CGLIB cho `@Configuration` full mode và cho proxy. Đo trên máy này với Boot 4.0.5: app chỉ có `spring-boot-starter` có 50 bean definition, khởi động 0,6 giây; thêm `spring-boot-starter-webmvc` (Tomcat, Jackson, MVC) là 146 definition dù app chỉ khai báo 2 bean. App thật có JPA hoặc MyBatis, Kafka, Redis, Security, Actuator thì nhiều hơn hẳn; đo bằng `ctx.getBeanDefinitionCount()` thay vì đoán.
- **Lỗi dời từ compile time sang startup.** Thiếu bean, trùng bean, cycle chỉ lộ ra lúc refresh. Đổi lại, vì `ApplicationContext` tạo sẵn mọi singleton, lỗi lộ ra **ngay lúc khởi động** chứ không phải ở request đầu tiên. Bật `spring.main.lazy-initialization=true` để khởi động nhanh hơn thì mất đúng lợi ích này: tài liệu Boot cảnh báo lỗi cấu hình bị phát hiện muộn và lần gọi đầu bị chậm.
- **Indirection.** Đọc code không thấy ai tạo object, ai bọc proxy. Bù lại bằng công cụ: `/actuator/beans` (bean và dependency), `/actuator/conditions` (vì sao có bean), `/actuator/startup` cùng `BufferingApplicationStartup` (bước nào chậm), `--debug` (condition evaluation report).
- **Giới hạn của proxy.** Mọi tính năng dựa trên BPP trả proxy (transaction, cache, async, retry) chỉ chạy khi lời gọi đi **qua proxy**: không có tác dụng khi gọi qua `this`, trên method `private` hay `final`, hay trên object tự `new`.
- **Khóa lúc tạo singleton.** Tài liệu Spring (mục Initialization Callbacks) nói `@PostConstruct` và init method chạy bên trong singleton creation lock của container; chúng chỉ nên kiểm tra cấu hình và chuẩn bị cấu trúc dữ liệu, không nên làm việc với bean bên ngoài hay đợi thread khác, nếu không có nguy cơ deadlock lúc khởi tạo.

## Lỗi thường gặp {#pitfalls}

### `@Async` hay `@Transactional` im lặng không chạy

- **Triệu chứng:** method `@Async` chạy trên thread của người gọi; `@Transactional` không rollback. Log khởi động có dòng WARN `is not eligible for getting processed by all BeanPostProcessors`.
- **Nguyên nhân:** bean bị tạo trong pha đăng ký BPP vì một BPP (hay BFPP) inject nó, trực tiếp hoặc qua chuỗi dependency, nên BPP tạo proxy chưa có mặt.
- **Cách sửa:** BPP khai báo bằng `static @Bean` hay `@Component` không có dependency nghiệp vụ; cần bean khác thì dùng `ObjectProvider<T>` và lấy lúc dùng lần đầu. Coi dòng WARN đó là lỗi phải sửa.

### `@Value` trong class config là `null`

- **Triệu chứng:** field `@Value` hay `@Autowired` của một class `@Configuration` là `null`; log INFO `@Bean method ... is non-static and returns an object assignable to Spring's BeanFactoryPostProcessor interface`.
- **Nguyên nhân:** method `@Bean` trả về BFPP mà không `static`, nên container phải tạo instance class config ở bước 5 để gọi method đó, lúc chưa có BPP nào xử lý `@Value`.
- **Cách sửa:** thêm `static` cho method trả BFPP (và BPP).

### Hai connection pool thay vì một

- **Triệu chứng:** số connection tới database gấp đôi; metrics Hikari có hai pool; `@PreDestroy` chỉ đóng một.
- **Nguyên nhân:** gọi một `@Bean` method từ `@Bean` khác trong lite mode (`proxyBeanMethods = false` hay `@Bean` trong `@Component`).
- **Cách sửa:** nhận dependency qua tham số method.

### Bean không được tìm thấy hoặc bị quét nhầm

- **Triệu chứng:** `NoSuchBeanDefinitionException` cho một class có `@Service`; hoặc bean của module khác xuất hiện, trùng tên.
- **Nguyên nhân:** `@SpringBootApplication` quét package của chính nó trở xuống; class nằm ngoài cây đó thì không được quét, còn đặt class main ở package quá cao thì quét cả thư viện.
- **Cách sửa:** đặt class main ở package gốc của service (tài liệu Boot, mục Structuring Your Code); bean của thư viện đưa vào bằng auto-configuration hay `@Import`, không bằng mở rộng scan.

### Service locator

- **Triệu chứng:** code nghiệp vụ gọi `context.getBean(...)` hay một `SpringContextHolder` static; test phải dựng context; lỗi `NullPointerException` khi class được dùng trước refresh.
- **Nguyên nhân:** dependency bị giấu, không khai báo trong constructor.
- **Cách sửa:** inject qua constructor; dependency tùy chọn hay lấy lúc chạy thì dùng `ObjectProvider<T>`.

### Khởi động chậm vì `@PostConstruct` nặng

- **Triệu chứng:** pod mất vài chục giây mới ready; thread dump lúc khởi động đứng ở một `@PostConstruct` gọi HTTP hay nạp cache.
- **Nguyên nhân:** init callback chạy tuần tự trên thread `main`, trong singleton lock.
- **Cách sửa:** chuyển sang `ApplicationReadyEvent`, `SmartInitializingSingleton` hay `SmartLifecycle`; đo bằng `/actuator/startup` trước khi đoán.

## Câu hỏi phỏng vấn {#interview}

### 1. IoC và DI khác nhau thế nào? Container của Spring làm những việc gì?

**Ý chính:** IoC là nguyên lý (quyền tạo và nối object chuyển từ code ứng dụng sang framework); DI là cách Spring hiện thực nó (dependency đi vào qua constructor, setter, field). Container làm bốn việc: đọc metadata thành `BeanDefinition`, tạo bean theo đúng thứ tự dependency, chạy post-processor (inject, init callback, proxy), quản lý lifecycle tới lúc đóng context. Nêu được tầng `BeanDefinition` là điểm phân biệt Senior với Junior.

**Hỏi nối tiếp:** Bean và object thường khác gì nhau? (Bean đi qua lifecycle và post-processor của container, nên có proxy và callback; object tự `new` thì không.) Service locator có phải IoC không? (Có đảo quyền tạo, nhưng dependency bị giấu và code phụ thuộc container; DI tốt hơn.)

### 2. `BeanFactory` khác `ApplicationContext` thế nào?

**Ý chính:** `ApplicationContext` mở rộng `BeanFactory`: tự đăng ký BFPP và BPP, lifecycle, event, `MessageSource`, `Environment`, nạp resource; và tạo sẵn singleton lúc refresh, nên lỗi cấu hình lộ ngay lúc khởi động. Bên trong, context ủy quyền cho một `DefaultListableBeanFactory`.

**Hỏi nối tiếp:** Có lúc nào dùng `BeanFactory` trần không? (Gần như không; tài liệu Spring viết "You should use an ApplicationContext unless you have a good reason for not doing so".) Lazy-init toàn bộ có nên bật trên production không? (Thường không: mất fail-fast lúc khởi động, request đầu chậm.)

### 3. Kể các bước khi một app Spring Boot khởi động

**Ý chính:** chuẩn bị `Environment` → tạo context → `refresh()`: nạp definition bằng `ConfigurationClassPostProcessor` (scan, `@Import`, auto-configuration) → chạy các BFPP → tạo và đăng ký BPP → `onRefresh` (Boot tạo web server) → tạo mọi singleton không lazy → start `SmartLifecycle`, `ContextRefreshedEvent` → `ApplicationStartedEvent` → runner → `ApplicationReadyEvent`, readiness `ACCEPTING_TRAFFIC`.

**Hỏi nối tiếp:** Nên nạp cache lúc khởi động ở đâu? (`ApplicationReadyEvent` hoặc `SmartLifecycle`, không phải `@PostConstruct`.) Readiness probe của Kubernetes nên báo sẵn sàng từ mốc nào? (Sau `ApplicationReadyEvent`; Boot đổi `ReadinessState` ở đó.)

### 4. `BeanFactoryPostProcessor` và `BeanPostProcessor` khác nhau ra sao? Vì sao `@Transactional` chạy được?

**Ý chính:** BFPP sửa definition trước khi có instance (`PropertySourcesPlaceholderConfigurer`, `ConfigurationClassPostProcessor`, MyBatis `MapperScannerConfigurer`); BPP xử lý instance và được phép trả về object khác. `@Transactional` chạy nhờ auto-proxy creator: trong `postProcessAfterInitialization` nó trả về proxy, container cache và inject proxy đó.

**Hỏi nối tiếp:** Vì sao BFPP khai báo bằng `@Bean` phải `static`? (Để container không phải tạo class config quá sớm; nếu không, `@Value`/`@Autowired` trong class đó không được xử lý.) BPP có áp dụng cho bean ở context cha không? (Không; BPP có phạm vi một container.)

### 5. `proxyBeanMethods` là gì? Vì sao auto-configuration của Boot đặt nó là `false`?

**Ý chính:** `true` (full mode): class config được subclass bằng CGLIB, gọi `@Bean` method từ method khác trả về singleton. `false` (lite mode): không subclass, lời gọi tạo object mới; dependency phải đi qua tham số method. Boot chọn `false`: không phải sinh subclass CGLIB cho hàng trăm class lúc khởi động, class có thể `final`, và dependency hiện rõ trong chữ ký method.

**Hỏi nối tiếp:** Một `@Bean` trong `@Component` hành xử thế nào? (Lite mode.) Bug nào hay gặp nhất khi chuyển sang `false`? (Gọi trực tiếp `dataSource()` và tạo thêm pool.)

### 6. Log "is not eligible for getting processed by all BeanPostProcessors" nghĩa là gì? Có nguy hiểm không?

**Ý chính:** bean đó được tạo trong pha đăng ký BPP, thường vì một BPP hay BFPP phụ thuộc nó, nên một số BPP đăng ký sau không xử lý nó. Có hỏng hay không tùy BPP nào bị lỡ: nếu là auto-proxy creator hay `AsyncAnnotationBeanPostProcessor` thì transaction, cache, async của bean đó mất tác dụng mà không có exception. Cách đúng là sửa phần khai báo BPP, không bỏ qua log.

**Hỏi nối tiếp:** Làm sao tìm ra BPP nào kéo bean đó lên sớm? (Trên Framework 7.0.6, chạy thử thấy log ghi luôn tên BPP đang được tạo, ví dụ `[eagerAuditPostProcessor]`; tài liệu còn lưu ý `@Resource` không khớp tên bean làm Spring phải duyệt các bean theo type, kéo thêm bean lên sớm.) Đánh dấu bean đó `ROLE_INFRASTRUCTURE` có sửa được không? (Chỉ tắt log, dành cho bean hạ tầng thật sự không cần post-process.)

### 7. App khởi động mất 90 giây. Bạn điều tra thế nào?

**Ý chính:** đo trước: `BufferingApplicationStartup` và `/actuator/startup` cho thời gian từng bước, từng bean; thread dump lúc khởi động xem `main` đang đứng ở đâu. Nguyên nhân hay gặp: `@PostConstruct` gọi HTTP hay nạp dữ liệu, kết nối tới hệ thống ngoài có timeout dài, scan quá rộng, auto-configuration thừa. Sửa: dời việc nặng sang sau khi ready hoặc chạy nền, thu hẹp scan, loại auto-configuration không dùng.

**Hỏi nối tiếp:** Lazy initialization có phải lời giải không? (Giảm thời gian khởi động nhưng dời chi phí và lỗi sang request đầu.) Spring Framework 6.2 có gì cho việc này? (`@Bean(bootstrap = BACKGROUND)` cho phép khởi tạo một singleton trên thread nền; xem javadoc `@Bean`.)

### 8. `FactoryBean` là gì? MyBatis biến một mapper interface thành bean bằng cách nào?

**Ý chính:** `FactoryBean<T>` là bean mà container gọi `getObject()` để lấy sản phẩm; `getBean("x")` trả sản phẩm, `getBean("&x")` trả chính factory. MyBatis-Spring dùng `MapperScannerConfigurer` (một `BeanDefinitionRegistryPostProcessor`) đăng ký mỗi mapper interface thành definition kiểu `MapperFactoryBean`; factory này trả proxy của mapper gắn với `SqlSession`.

**Hỏi nối tiếp:** Vì sao phải đăng ký ở mức definition chứ không phải BPP? (Interface chưa có bean nào để BPP xử lý; phải tạo definition trước.) `FactoryBean` khác `@Bean` method ở đâu? (`FactoryBean` là class tái sử dụng được, cho thư viện; `@Bean` là cấu hình trong app.)

## Tự kiểm tra {#self-check}

```quiz
q: Một `BeanFactoryPostProcessor` chạy vào lúc nào?
- Sau khi mọi singleton đã được tạo, trước `ContextRefreshedEvent`
- Sau khi mọi `BeanDefinition` đã được nạp, trước khi bean thường nào được tạo *
- Mỗi lần một bean được tạo, trước `@PostConstruct`
- Khi `ApplicationReadyEvent` được publish
why: Ở bước `invokeBeanFactoryPostProcessors` của refresh. Output ở phần Cơ chế: BFPP thấy 53 definition nhưng `orderService instance exists = false`. Việc chạy quanh từng bean là của `BeanPostProcessor`.
q: Vì sao method `@Transactional` của một `@Service` có transaction khi được gọi từ controller?
- Vì Spring sửa bytecode của class lúc compile
- Vì `@Transactional` là annotation của JDK được JVM hiểu
- Vì một `BeanPostProcessor` trả về proxy thay cho bean, và controller được inject proxy đó *
- Vì `BeanFactoryPostProcessor` đổi class của bean thành class con
why: Auto-proxy creator chạy trong `postProcessAfterInitialization`, trả proxy; container cache proxy và inject nó. Proxy mở và commit transaction quanh lời gọi.
q: Với `@Configuration(proxyBeanMethods = false)`, `@Bean Repo orders() { return new Repo(pool()); }` và `@Bean ConnectionPool pool()` cho ra mấy `ConnectionPool`?
- Một, vì `ConnectionPool` là singleton
- Hai: bean `pool` và object tạo bởi lời gọi `pool()` trong `orders()` *
- Không cái nào, vì lite mode không hỗ trợ gọi `@Bean` method
- Tùy thứ tự Spring tạo bean
why: Lite mode không có subclass CGLIB chặn lời gọi, nên `pool()` là lời gọi Java thường tạo object mới. Ví dụ ConfigModeDemo đếm được 3 pool cho hai `Repo`.
q: Log khởi động có dòng `Bean 'auditSink' ... is not eligible for getting processed by all BeanPostProcessors`. Kết luận nào đúng nhất?
- Chỉ là thông báo, bỏ qua được
- `auditSink` bị tạo trong pha đăng ký BPP; các BPP đăng ký sau không xử lý nó, nên proxy (`@Async`, `@Transactional`) của nó có thể bị mất *
- `auditSink` bị tạo hai lần
- Spring sẽ tự tạo lại `auditSink` sau khi đăng ký xong BPP
why: Tài liệu Spring: bean được tạo ở pha này "not eligible for full post-processing". Spring không tạo lại; bean trần ở lại trong cache suốt đời app.
q: Một class `@Configuration` có field `@Value("${payment.timeout-ms:1000}") Integer timeoutMs` và một method `@Bean BeanFactoryPostProcessor ...` không `static`. Field có giá trị gì?
- `1000`, giá trị mặc định
- Giá trị từ property, như mọi `@Value`
- `null`, vì class config bị tạo trước khi BPP xử lý `@Value` được đăng ký *
- App không khởi động được
why: Để gọi method không static, container phải tạo class config ở bước chạy BFPP. Chạy thử: `timeoutMs = null`; thêm `static` thì `timeoutMs = 2500`.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

### Bối cảnh

Team platform viết một thư viện audit nội bộ: gắn `@Audited` lên một service là mọi lời gọi public của nó được ghi lại. `AuditSink` gửi event tới audit store; method `send` có `@Async` để không làm chậm request. Sau khi service thanh toán dùng thư viện, p99 latency của API thanh toán tăng đúng bằng thời gian gửi audit. Log khởi động có một dòng WARN không ai đọc.

### Code ban đầu

```java
@SpringBootApplication
@EnableAsync
public class AuditApp {
    public static void main(String[] args) throws Exception {
        SpringApplication app = new SpringApplication(AuditApp.class);
        app.setBannerMode(Banner.Mode.OFF);
        app.setLogStartupInfo(false);
        try (var ctx = app.run(args)) {
            PaymentService payments = ctx.getBean(PaymentService.class);
            System.out.println("PaymentService bean: " + payments.getClass().getSimpleName());
            System.out.println("AuditSink bean:      " + ctx.getBean(AuditSink.class).getClass().getSimpleName());
            System.out.println("charge -> " + payments.charge("ORD-42", 150_000)
                    + " (caller thread " + Thread.currentThread().getName() + ")");
            Thread.sleep(300); // let an async send finish before the context closes
        }
    }
}

/** Marks a bean whose public calls must be audited (an internal library annotation) */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
@interface Audited {}

interface PaymentService {
    String charge(String orderId, long amount);
}

@Audited
@Service
class DefaultPaymentService implements PaymentService {
    @Override
    public String charge(String orderId, long amount) {
        return "CHARGED " + orderId;
    }
}

/** Ships audit events to a remote store; must never block the caller */
@Component
class AuditSink {
    @Async
    public void send(String event) {
        System.out.println("AuditSink.send on thread " + Thread.currentThread().getName() + ": " + event);
    }
}

/** Shared wrapping logic: a JDK proxy that reports each call */
abstract class AuditProxySupport implements BeanPostProcessor {
    abstract AuditSink sink();

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {
        if (!bean.getClass().isAnnotationPresent(Audited.class)) return bean;
        Class<?>[] interfaces = ClassUtils.getAllInterfaces(bean);
        return Proxy.newProxyInstance(bean.getClass().getClassLoader(), interfaces, (proxy, method, args) -> {
            try {
                Object result = method.invoke(bean, args);
                sink().send(beanName + "." + method.getName());
                return result;
            } catch (InvocationTargetException e) {
                throw e.getTargetException();
            }
        });
    }
}

/** Version 1: Ordered "so that it runs first", and the sink injected through the constructor */
@Component
@Profile("buggy")
class EagerAuditPostProcessor extends AuditProxySupport implements Ordered {
    private final AuditSink sink;

    EagerAuditPostProcessor(AuditSink sink) { this.sink = sink; }

    @Override AuditSink sink() { return sink; }

    @Override public int getOrder() { return Ordered.HIGHEST_PRECEDENCE; }
}
```

Chạy với `--spring.profiles.active=buggy`:

```text
WARN ... BeanPostProcessorChecker : Bean 'auditSink' of type [ioc.audit.AuditSink] is not eligible for getting processed by all BeanPostProcessors (for example: not eligible for auto-proxying). Is this bean getting eagerly injected/applied to a currently created BeanPostProcessor [eagerAuditPostProcessor]? Check the corresponding BeanPostProcessor declaration and its dependencies/advisors. If this bean does not have to be post-processed, declare it with ROLE_INFRASTRUCTURE.
PaymentService bean: $Proxy37
AuditSink bean:      AuditSink
AuditSink.send on thread main: defaultPaymentService.charge
charge -> CHARGED ORD-42 (caller thread main)
```

### Phân tích

1. `AuditSink bean: AuditSink` là class trần, không có `$$SpringCGLIB$$`: không có proxy `@Async`. `send` chạy trên `main`, **trước** khi `charge` trả về: mọi request thanh toán phải đợi audit.
2. Vì sao: `EagerAuditPostProcessor` implements `Ordered`, nên nó cùng nhóm "Ordered" với `AsyncAnnotationBeanPostProcessor`. Container tạo hết BPP của nhóm rồi mới đăng ký. Tạo `EagerAuditPostProcessor` cần `AuditSink`, nên `AuditSink` được tạo khi `AsyncAnnotationBeanPostProcessor` **chưa** được đăng ký.
3. Bean trần nằm luôn trong singleton cache. Spring không tạo lại, không ném exception; dấu vết duy nhất là dòng WARN, và Framework 7 ghi luôn tên thủ phạm: `[eagerAuditPostProcessor]`.
4. `PaymentService bean: $Proxy37` cho thấy BPP của thư viện vẫn chạy: lỗi không nằm ở logic audit mà ở **thời điểm tạo** bean.

### Sửa

Bỏ `Ordered` (BPP này không cần chạy trước ai) và không giữ tham chiếu tới bean nghiệp vụ lúc tạo BPP: inject `ObjectProvider<AuditSink>` và chỉ lấy `AuditSink` ở lần gửi đầu tiên, lúc mọi BPP đã đăng ký xong.

```java
/** Version 2: no ordering games, and the sink is looked up on first use */
@Component
@Profile("!buggy")
class LazyAuditPostProcessor extends AuditProxySupport {
    private final ObjectProvider<AuditSink> sink;

    LazyAuditPostProcessor(ObjectProvider<AuditSink> sink) { this.sink = sink; }

    @Override AuditSink sink() { return sink.getObject(); }
}
```

Output (không còn dòng WARN):

```text
PaymentService bean: $Proxy37
AuditSink bean:      AuditSink$$SpringCGLIB$$0
charge -> CHARGED ORD-42 (caller thread main)
AuditSink.send on thread task-1: defaultPaymentService.charge
```

`AuditSink` giờ là proxy, `send` chạy trên `task-1` (executor mặc định của Boot) sau khi `charge` đã trả về.

### Một biến thể đáng biết

Chạy thử thêm một phiên bản: inject `AuditSink` qua constructor nhưng **không** implements `Ordered`. Dòng WARN vẫn xuất hiện (thủ phạm `[unorderedAuditPostProcessor]`), nhưng `AuditSink bean: AuditSink$$SpringCGLIB$$0` và `send` chạy trên `task-1`: lần này may mắn, vì nhóm "còn lại" được tạo sau khi nhóm "Ordered" (có `AsyncAnnotationBeanPostProcessor`) đã đăng ký. Bài học: cùng một dòng WARN, có hỏng hay không phụ thuộc thứ tự nhóm, nên không được dựa vào may mắn; sửa phần khai báo cho tới khi hết WARN.

### Checklist cho BPP trong thư viện dùng chung

- Khai báo bằng `static @Bean` (trong auto-configuration) hay class không có dependency nghiệp vụ.
- Cần bean khác thì `ObjectProvider<T>`, lấy lúc dùng.
- Chỉ implements `Ordered`/`PriorityOrdered` khi có lý do thật, và hiểu nó đổi thời điểm tạo dependency.
- Test tích hợp của thư viện kiểm tra log khởi động không có `is not eligible for getting processed`.

## Bài tập {#exercises}

### Bài 1: Một `BeanFactoryPostProcessor` đặt lazy

Viết một BFPP (khai báo `static @Bean`) đặt `lazyInit = true` cho mọi bean definition trong package `...report` của service bạn, rồi in tên các definition đã sửa. Thêm log trong constructor của một bean report.

**Làm đúng là:** app vẫn khởi động; constructor của bean report không chạy lúc khởi động mà chạy ở lần đầu bean được dùng; bạn giải thích được vì sao BFPP không được gọi `beanFactory.getBean(...)` (nó sẽ tạo bean quá sớm, trước khi BPP được đăng ký).

### Bài 2: Tìm lỗi

```java
record RetryPolicy(int maxAttempts) {}

@Configuration
class PaymentRetryConfig {
    @Value("${payment.retry.max-attempts:3}")
    private int maxAttempts;

    @Bean
    BeanFactoryPostProcessor clientNamesValidator() {
        return bf -> { /* checks client bean names */ };
    }

    @Bean
    RetryPolicy paymentRetryPolicy() {
        return new RetryPolicy(maxAttempts);
    }
}
```

Chạy với `--payment.retry.max-attempts=5`. `paymentRetryPolicy().maxAttempts()` bằng bao nhiêu? Sửa thế nào?

**Làm đúng là:** trả lời `0` (field `int` không được inject nên giữ giá trị mặc định của Java, không phải `3` hay `5`; chạy thử đúng như vậy), chỉ ra dòng log INFO tương ứng, sửa bằng `static` cho `clientNamesValidator`, và giải thích vì sao sửa được (class config không còn phải tạo ở bước chạy BFPP). Hậu quả trên production: một client không bao giờ retry mà không ai biết.

### Bài 3: Đếm connection pool

Một class `@Configuration(proxyBeanMethods = false)` có `@Bean HikariDataSource dataSource()`, `@Bean JdbcTemplate jdbcTemplate() { return new JdbcTemplate(dataSource()); }` và `@Bean NamedParameterJdbcTemplate namedJdbc() { return new NamedParameterJdbcTemplate(dataSource()); }`.

**Làm đúng là:** trả lời 3 pool, viết lại bằng tham số method (`jdbcTemplate(DataSource dataSource)`), và kiểm chứng bằng log của Hikari (mỗi pool log một dòng `Starting...` với tên pool) hoặc bằng metric `hikaricp.connections` trên `/actuator/metrics`.

### Bài 4: `@Timed` không làm hỏng bean khác

Viết annotation `@Timed` và một BPP bọc bean có annotation đó bằng proxy, ghi thời gian mỗi lời gọi vào `MeterRegistry`. Trong app có một bean `@Async` nữa.

**Làm đúng là:** log khởi động không có `is not eligible for getting processed`; bean `@Async` vẫn chạy trên thread của executor; BPP lấy `MeterRegistry` qua `ObjectProvider`; có một test dựng context và kiểm tra cả hai điều trên.

### Bài 5: Đo thời gian khởi động

Trong service thật của bạn, dùng `application.setApplicationStartup(new BufferingApplicationStartup(2048))`, bật endpoint `startup` của Actuator, liệt kê 5 bước `spring.beans.instantiate` lâu nhất.

**Làm đúng là:** có bảng 5 bean kèm thời gian; với mỗi bean nói được nó chậm vì gì (kết nối ngoài, nạp dữ liệu, scan) và việc đó có nên dời sang `ApplicationReadyEvent` hay không.

## Tài liệu tham khảo {#references}

- [The IoC Container](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html), Spring Framework Reference: định nghĩa IoC và DI.
- [Container Overview](https://docs.spring.io/spring-framework/reference/core/beans/basics.html): configuration metadata, khởi tạo và dùng container.
- [Bean Overview](https://docs.spring.io/spring-framework/reference/core/beans/definition.html): `BeanDefinition`, mục "Overriding Beans".
- [The BeanFactory API](https://docs.spring.io/spring-framework/reference/core/beans/beanfactory.html): bảng "Feature Matrix" `BeanFactory` vs `ApplicationContext`.
- [Container Extension Points](https://docs.spring.io/spring-framework/reference/core/beans/factory-extension.html): `BeanPostProcessor`, mục "BeanPostProcessor instances and early initialization", `BeanFactoryPostProcessor` khai báo `static`, `FactoryBean`.
- [Basic Concepts: @Bean and @Configuration](https://docs.spring.io/spring-framework/reference/core/beans/java/basic-concepts.html): full mode và lite mode.
- [Using the @Configuration annotation](https://docs.spring.io/spring-framework/reference/core/beans/java/configuration-annotation.html): inter-bean dependency, subclass CGLIB và giới hạn của nó.
- [Programmatic Bean Registration](https://docs.spring.io/spring-framework/reference/core/beans/java/programmatic-bean-registration.html): `BeanRegistrar` của Spring Framework 7.
- [Customizing the Nature of a Bean](https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html): init callback chạy trong singleton creation lock.
- [SpringApplication](https://docs.spring.io/spring-boot/reference/features/spring-application.html), Spring Boot Reference: failure analyzer, lazy initialization, thứ tự application event, application startup tracking.
- [Structuring Your Code](https://docs.spring.io/spring-boot/reference/using/structuring-your-code.html): đặt class main ở package gốc.
- Javadoc [`BeanPostProcessor`](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/beans/factory/config/BeanPostProcessor.html) và [`@Bean`](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/context/annotation/Bean.html) (mục BeanPostProcessor- và BeanFactoryPostProcessor-returning `@Bean` methods, `bootstrap`).
