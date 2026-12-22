---
name: prep-ui
description: UI design rules for this interview-prep study app (web/ and the Android build of it). Use when designing, mocking up, building or reviewing any screen or component — Today/home, Inbox, topic roadmap, pattern page, problem attempt log, review queue, graph view, tree view, lessons and animations — or when picking colours, type, icons, layout, density or UI copy for the app.
---

# prep-ui

Design rules for the app in `web/` (the Android app in `mobile/` packs the same build).
Read this before drawing a mockup or writing a screen, so every screen looks like one app.

**Status (2026-11-17):** the upgrade decided on 2026-11-16 is built on branch
`feat/topic-workspace` (not committed yet when this was written):
- the topic-workspace shell, Today with new learning, pattern tabs, variants and ladders
- lessons as Markdown with animations (`motion`), quizzes and Parsons drills, rewritten to the
  academic lesson standard of `web/data/README.md`
- guess-the-pattern drill, mistake log, cheat sheet, compare pages, study session with timer,
  mock interview, tracks and interview plan, FSRS (opt-in), Android reminder, reading settings
- pages live in `web/src/pages/`, components in
  `web/src/components/{shell,common,pattern,problem,session}/`, animations in `web/src/viz/`

**Not built yet (later):**
- images and diagrams in notes
- Obsidian-vault export
- sharing a link from the phone into the Inbox
- per-topic section templates beyond the four kinds
- English versions of most lessons (`.en.md`; the app falls back to Vietnamese)

Say so plainly when asked; do not describe them as working. Before changing the data model
or a settled rule, ask.

## Upgrade plan (decided 2026-11-16)

Proposal with demos: https://claude.ai/artifact/M2bK5bTWzFNX8G92XiDGpk. The user settled these;
they are the rules now, described in the sections below.

| # | Decision |
| --- | --- |
| 1 | Lessons live in Markdown files (`data/<module>/lessons/<id>.<lang>.md`); interactive blocks are fenced (` ```viz `, ` ```quiz `, ` ```parsons `) |
| 2 | Guess-the-pattern is a separate Recognition metric; it never counts towards a level |
| 3 | Today offers new learning, not only reviews, within a daily minute budget |
| 4 | Animations are TypeScript tracers that record frames, drawn with the `motion` library |
| 5 | Problem briefs (for the drill) are written in data/, in our own words, never copied |
| 6 | Patterns have variants; "Got it" needs every core variant covered (see levels) |
| 7 | Problems the user adds can be given a variant (`Problem.variants` in the notebook) |
| 8 | App shell: header with shared screens and one tab per topic; the sidebar holds only the open topic's roadmap |
| 9 | Shared screens (Today, Review, Inbox...) have no sidebar |

Mockups of the first version: https://claude.ai/artifact/2YeqxRgKmTPUi12qejw52o. Mockups
load web fonts and use raw hex; the real app must not (see Visual language).

## What the app is

A personal study notebook for interview prep across several topics (DSA, Java, Database,
System Design, Spring, Behavioral), organised **by pattern**. The user solves problems and
writes notes in their own words; `web/data/` adds a curated roadmap, academic lessons,
animations and problem ladders as suggestions.

The loop every screen serves: **Learn → Solve → Note → Review.**

```
Topic → Phase → Pattern (ordered; `requires` other patterns first)
Pattern → Variants (sub-types, from data/) → ladder of problems (example, solo, challenge)
Pattern ↔ Problem       many-to-many; the same URL is one problem
Problem → Attempt[]     date, minutes, outcome, mistake tags, code, note
Pattern → Resources, note sections, Q&A cards
Guess[]                 the drill's answers (Recognition metric)
```

- **Roadmap** = the user-ordered phases and patterns of a topic. data/ adds per item
  `priority` (must / important / optional), `requires` and `minutes`, read through
  `notebook/roadmap.ts` and never copied into the notebook.
- **Progress is derived, never ticked by hand** (except pure-theory patterns). Levels are
  worked out in `notebook/logic.ts`:

  | Level | When |
  | --- | --- |
  | Not started | Nothing the user did yet |
  | Learning | Notes in the user's own words, a problem tried, a card, a takeaway on material |
  | Got it | 3 problems solved alone, **and** every core variant (`core !== false`) that has problems has one solved alone |
  | Mastered | Got it, plus 3 problems solved alone again ≥ 7 days after the first try, and nothing overdue |

  Patterns whose item has no variants keep the plain "3 solved alone" rule. Sample texts
  that came in with a suggestion never count: `ownText` (logic.ts) tells them apart. The
  `samples` value from `useSamples()` carries the sample texts, the variant lookups and the
  card schedule, so every screen computes the same level. A review more than 7 days overdue
  drops the pattern one level.
- **Attempt outcome**: solved alone / needed a hint / read the solution. Redo after 1 day
  (solution), 3 days (hint), growing gaps (alone).
- **Q&A cards** are scheduled Fixed (default) or FSRS (opt-in in Settings, `ts-fsrs`, derived
  by replaying the review history; nothing extra stored).
- data/ modules are a **suggestion source**: adding an item makes a pattern with its sample
  theory, problems and links (with Undo); what is not added is offered on the pattern page.

## Screens

**App shell** (`components/shell/`). A sticky **header**: the `❯ ~/interview-prep` prompt,
the shared screens Today / Review (due count) / Inbox (count), one **tab per topic** (each
tab returns to the last screen opened in that topic, `lastTopicRoutes`; tabs fold into a
"● DSA ▾" menu when they do not fit; below `2xl` the shared screens, search and sync show as
icons so the tabs fit a 1366px laptop), search (Ctrl K), Graph, sync status, settings.
The left **topic sidebar** shows only when the screen belongs to a topic
(`activeTopicId` in `state/workspace.ts`) and is not a focus screen (the problem page):
topic progress, track switch, plan line, Next, the roadmap tree of this topic, cheat-sheet
link, and the "Edit roadmap" toggle. Ctrl+B hides it. Reordering, adding and deleting
appear only in edit mode (`editRoadmap`). Shared screens have no sidebar; content is capped
at `max-w-270`. Phones: a top bar with the topic menu and a "Roadmap" drawer, and a bottom
bar Today / Review / Learn / Inbox / Search.

**Today.** Heading "Today: N tasks, about X" against the daily budget (`dailyMinutes`,
device setting). Order: the **Learn next** card (`learnNext` in `notebook/today.ts`:
continue the pattern being learned, else the first pattern below Got it whose
prerequisites are met in the last topic's roadmap, must-know first inside a phase,
respecting the topic's track), then reviews (overdue first; those beyond the budget in
their own group, and then no new learning is offered), then the guess-the-pattern task,
the Inbox, topic cards, and a small stats row. "Start" runs a **study session**
(`pages/session-page.tsx`); "Mock interview" opens the mock.

**Topic page.** The roadmap drawn as a path: phase nodes filled / ringed / hollow,
finished phases folded, the current phase open, Next highlighted, patterns whose
prerequisites are not met dimmed with "Nên học trước: …" (never locked). Priority stars
(must = filled `text-warn`, important = outline `text-link`) with a legend. The **track**
switch (Fast = must-know only, Full = all; per topic, device setting), the **interview
plan** panel (date and hours per week → patterns per week, on track / behind;
`notebook/plan.ts`), links to the cheat sheet and the compare pages.

**Pattern page** (`pages/pattern-page.tsx`). Header with level and a mastery strip
(outcome bar, a plain sentence, and the Recognition line "Nhận diện: 4/5 đúng · 30 ngày").
Tabs in the URL `#/pattern/<id>/<tab>`:
- **Học (learn)** for a DSA pattern: the Learning path in two parts
  (`components/pattern/pattern-lesson.tsx`), switched by a tablist, opening on the part that
  holds Next:
  - **Phần 1 · Lý thuyết**: the lesson's `# Lý thuyết` part in `LessonReader` (one `##`
    step at a time, or "read as one page"), then "Ghi lại bằng lời của bạn" (Recognition,
    Idea, Template in the user's own words; a step counts once its section holds own words),
    then the pitfalls.
  - **Phần 2 · Thực hành**: the lesson's `# Thực hành` part (worked example, Parsons
    template drill, references), then **Bài tập theo dạng**: one ladder per variant
    (Example → Solo → Challenge, picks from data/ first so adding a problem never swaps
    them; a variant is covered once one of its problems is solved alone; non-core variants
    say where they are taught). "Read this part of the lesson" jumps to the variant's
    heading in Part 1.
  - Theory patterns and other topic kinds: the lesson card (same two parts when the lesson
    has them) and the note sections.
- **Bài (problems)**: the problems-done table at full width (problem, Variant when the
  pattern has variants, platform, level, status, attempts, last tried, redo date; fixed
  column widths, sort per column remembered on the device, funnel filters), then the
  suggested problems with filters, sort and "Add all" (only what is shown).
- **Ghi chú (notes)**: every note section, and the sample notes not copied in yet.
- **Thẻ & tài liệu (more)**: material read, interview questions (cards), suggested links,
  prerequisites and related patterns, compare pages that include the pattern.

**Problem page** (focus, no sidebar; `pages/problem-page.tsx`). Left: the statement (the
data/ `brief`, "Open the statement"), "How to solve a problem" (7 steps; folds itself after
it has been read on 3 problems), "Stuck?" (solution links, AI prompts). Right: the **timer**
(per problem, survives a reload; after `THINK_MINUTES` a nudge towards "Stuck?"), **Done**
(opens the attempt form with the minutes filled in), the attempt history, general notes.
Under the title: derived status, level, the variant select (data/'s value as default; the
user's choice is stored per pattern), the ladder tag ("Window ngắn nhất · Tự làm"). Back and
`‹ n / N ›` step through the problem table of the pattern it was opened from
(`lastPatternId`).

**Review.** Due problems and Q&A cards across topics; cards drilled one at a time (answer
aloud, reveal, grade Forgot / Fuzzy / Solid with "next in n days" from the active schedule).

**Guess the pattern** (`#/drill`). Rounds of 10 from the briefs of problems whose patterns
the user is learning: interleaved, weaker patterns more often, distractors from past
confusions, compare pages and the same phase; then "which variant?". Answers are stored as
`guesses`; the Recognition metric never changes a level.

**Mistake log** (`#/mistakes`): the attempts' mistake tags by count, trend and pattern.
**Cheat sheet** (`#/cheatsheet/<topic>`): recognition, template and pitfalls per pattern,
own words first, copy as Markdown. **Compare** (`#/compare/<id>`): two look-alike patterns
side by side, from `data/<module>/compare/*.md`. **Mock interview** (`#/mock`): a hidden
pattern, 45-minute countdown, talk-aloud checklist, rubric, then the attempt is logged.
**Study session** (`#/session`): today's plan one task after another, with a session bar on
the problem and pattern pages.

**Settings.** Sync, language, theme, daily budget, card schedule (Fixed / FSRS), reading
(lesson text size and line width, CSS variables `--lesson-text`, `--lesson-width`), and on
Android a daily reminder (`@capacitor/local-notifications`, the next occurrence scheduled
with that day's plan).

**Graph** (`pages/graph-page.tsx`) opens on the **prerequisite map** of one topic
(`notebook/prereq-map.ts`: columns left to right by the longest chain of `requires`, boxes
styled by level with the level in words, Next outlined, the topic's track applied; linked
from the topic page as "Bản đồ"), with a switch to the **link graph**
(`react-force-graph-2d`). The graph canvas cannot read Tailwind classes: read colour tokens
with `getComputedStyle` and redraw on theme change.

**Command palette** (Ctrl/⌘ K, `/`, the header's search button; `#/search` is the same as a
page for phones): actions (session, drill, mock, mistake log, cheat sheet, switch topic,
sidebar, settings, theme...), notebook search, and lesson headings
(`components/shell/palette.ts`). `?` opens the list of every shortcut
(`components/shell/shortcuts-dialog.tsx`): add a row there whenever a key is added. J / K
step through the problem table on the problem page.

Other topics get their own template later. Proposed, not settled:
- System Design: Requirements → Estimates → Design → Deep dive → Trade-offs
- Behavioral: a STAR story bank mapped to common questions

## Lessons and animations

- How lessons are written (the academic standard: Bài toán, Ý tưởng, Thuật toán, Tính đúng
  đắn, Độ phức tạp, Các dạng, Nhận diện và phân biệt, Lỗi thường gặp, Tự kiểm tra; then
  Bài mẫu, Luyện template, Tài liệu tham khảo), the block formats and the scene table live
  in `web/data/README.md`. `src/content/content-quality.test.ts` checks every DSA lesson
  against it (sections, a heading per variant, blocks that parse and run, briefs).
- `web/src/viz/`: `types.ts` (Frame, View kinds: array, map, vars, stack, queue, list,
  grid, tree, graph, table), `views/*`, `player.tsx` (step, play, scrub, speed, "guess
  first" questions, highlighted code), `scenes/*` registered in `scenes/index.ts`. A frame is
  plain data; `useReducedMotion` turns movement off.

## Visual language

The palette is VS Code Light Modern / Dark Modern, defined once in `web/src/index.css`.
Use its Tailwind tokens; **never write a hex value in a component.**

| Use | Token / class |
| --- | --- |
| Page, sidebar | `bg-background` (sidebar: `bg-muted` or `bg-card` against it) |
| Text, secondary, faint | `text-foreground`, `text-muted-foreground`, `text-faint` |
| Lines | `border-border`, `border-border-strong` |
| Primary action, links, focus | `bg-primary`, `text-link`, `ring-ring` |
| Selected tree row | `bg-info-bg text-link` |
| Code | `bg-code`, `bg-code-bar`, Shiki (Light+ / Dark+) via `components/code-block.tsx` |

Status colours use the `Tag` tones in `web/src/components/tag.tsx`:

| Meaning | Tone |
| --- | --- |
| Solved alone, Easy | `ok` |
| Needed a hint, Medium, review due, must-know | `warn` |
| Read the solution, Hard, overdue | `danger` |
| Not done / not started | `neutral` |
| Theory / Learning, important | `link` |
| Q&A card, guess-first question | `purple` |

Mastery is shown as a 4-step meter plus its text label. Never rely on colour alone.

**Lesson typography** (`components/common/markdown.tsx`, asked for on 2026-11-17 because
headings, labels and text looked alike): `#`/`##` 19px semibold with a rule under it and
wide space above; `###` 16px semibold after a small `bg-link` square; `####` a 12px
uppercase muted label; a paragraph that opens with a short bold label (`**Ví dụ.**`,
`**Dấu hiệu:**`, ≤ 32 characters) shows the label as that small uppercase caption above
the text. Body text 1.75 line-height, paragraphs 16px apart (more than the line gap).

**Topic colours** are the `--topic-{blue,orange,teal,purple,green,pink,gray}` tokens in
`index.css`, used through `TopicDot` in `components/common/badges.tsx` (also `LevelTag`,
`LevelMeter`, `OutcomeTag`, `OutcomeBar`, `LevelBar`).

Type and shape:
- **Fonts: system only** (`font-sans`, `font-mono`): the app works offline and in the
  Android WebView. No Google Fonts.
- **Sizes:** the `text-11 … text-24` tokens from `index.css` (check a size exists there
  before using it). Body line-height 1.6. Mono for counts, dates, durations and code.
- **Radius:** `rounded-sm/md/lg` from `--radius`. Tags are square (3px); pills are round.
- **Density:** desktop dense like VS Code (tree rows 22–26px, list rows 34–44px); phone:
  every touch target ≥ 44px.
- **Icons:** `lucide-react` only. No emoji. The `❯ ~/…` prompt is the one flourish.
- **Light and dark** are both first-class. Check every new screen in both.
- **Avoid:** gradient backgrounds, cards with a coloured left border, heavy shadows.

## Components

- Reuse `web/src/components/ui/` (shadcn on Radix, restyled): alert-dialog, button,
  checkbox, collapsible, dialog, dropdown-menu, progress, sonner, textarea, toggle-group,
  toggle. To add one: `npx shadcn@latest add <name>`, then change `import { cn } from "cn"`
  to `import { cn } from "@/lib/utils"`.
- Reuse the app components: `Tag`, `Segmented`, `Section`, `CodeBlock`, `CopyButton`,
  `FileTabs`, `ConfirmDialog`, `InlineText`, `Markdown` (+ `markdown-blocks.tsx` for fenced
  blocks), `LessonReader`, `FilterMenu`.
- Libraries: `@headless-tree/react` (sidebar tree), `@tanstack/react-table` v9 (problem
  table; the problem pager shares `useProblemTable`), `react-force-graph-2d` (link graph,
  lazy), `motion` (animations), `ts-fsrs` (opt-in card schedule),
  `@capacitor/local-notifications` (Android reminder, loaded on demand).
- State lives in Zustand stores (`notebook/store.ts`, `state/ui.ts`; session and mock in
  `state/session.ts`, `state/mock.ts`, kept in sessionStorage). Components read through
  selectors.

## Copy and i18n

- Every user-visible string goes through i18next, key in **both**
  `web/src/i18n/locales/vi.json` and `en.json` (a test checks the key sets match).
- Vietnamese is the default. DSA terms stay in English inside Vietnamese copy; the term list
  is in `web/data/README.md` ("Viết tiếng Việt: thuật ngữ giữ tiếng Anh").
- **User-written content is single-language:** stored as typed, never as `{ vi, en }`.
- **Tone:** short and concrete. Say what will happen ("Redo after 3 days").

## Accessibility (also for mockups)

- Real `<button>`, `<a href>`, `<input>` + `<label>`; `aria-label` on icon-only buttons.
- Text contrast ≥ 4.5:1, including 11–12px grey labels, in both themes.
- Tables and wide drawings sit in their own `overflow-x-auto` box; the page never scrolls
  sideways.
- Focus visible (`focus-visible:ring-2 ring-ring`). Tablists use roving focus with arrows.

## Rules that hold the data together

- **Never read the clock while rendering.** Use `useNow()` from `lib/clock.ts`.
- **Never edit a notebook object in place.** Every change goes through `notebookActions`.
- **Deleting marks an entity `deleted`; it never removes it.**
- **A long text that loses a merge becomes a Conflict**, shown with `ConflictList`.
- **The URL hash is the router** (`#/pattern/x/learn`): never use `href="#id"` for in-page
  jumps; scroll with JavaScript.

## Open questions — ask, do not decide

1. Images and diagrams. Proposed: separate Drive files, never inside the notebook JSON.
2. The Obsidian-vault export format.
3. FSRS: cap the longest interval (e.g. 120 days)?
4. Android reminder: schedule the next 7 days instead of only the next one?
