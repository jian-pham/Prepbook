import { useEffect, useId, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { ConflictList } from "@/components/common/conflicts"
import { INPUT } from "@/components/common/editing"
import { PageHeader, Panel } from "@/components/common/page"
import { Segmented } from "@/components/segmented"
import { SyncStatusLine } from "@/components/shell/sync-status"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useContent } from "@/content/context"
import { LANGUAGES, readLang } from "@/i18n/languages"
import { errorText } from "@/lib/errors"
import { LESSON_TEXT_SIZES, LESSON_WIDTHS } from "@/lib/reading"
import {
  cancelReminder,
  notificationsAllowed,
  parseTime,
  remindersAvailable,
} from "@/lib/reminders"
import { THEMES, setTheme, useThemeStore } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { downloadNotebook, readImportFile, type ImportResult } from "@/notebook/files"
import { useLang } from "@/notebook/hooks"
import { CARD_SCHEDULES } from "@/notebook/logic"
import { notebookActions } from "@/notebook/store"
import { DailyBudgetSelect } from "@/pages/today-page"
import { driveSync, useSyncStore } from "@/sync"
import { isNativeApp } from "@/sync/auth"
import { uiActions, useUiStore } from "@/state/ui"

const BUTTON_STATUSES = new Set(["login", "offline", "error"])

/** The segmented controls get a 44px touch target on phones */
const TOUCH = "max-md:[&_button]:h-11"

function ReadingSetting() {
  const { t } = useTranslation()
  const reading = useUiStore((s) => s.reading)
  return (
    <Panel title={t("settings.reading")}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <span className="flex items-center gap-2 text-14">
          {t("reading.text")}
          <Segmented
            label={t("reading.text")}
            className={TOUCH}
            value={reading.lessonText}
            onChange={(lessonText) => uiActions.setReading({ lessonText })}
            options={LESSON_TEXT_SIZES.map((value) => ({ value, label: t(`reading.${value}`) }))}
          />
        </span>
        <span className="flex items-center gap-2 text-14">
          {t("reading.width")}
          <Segmented
            label={t("reading.width")}
            className={TOUCH}
            value={reading.lessonWidth}
            onChange={(lessonWidth) => uiActions.setReading({ lessonWidth })}
            options={LESSON_WIDTHS.map((value) => ({ value, label: t(`reading.${value}`) }))}
          />
        </span>
      </div>
      <p className="mt-2 text-12 text-faint">{t("reading.hint")}</p>
    </Panel>
  )
}

function CardScheduleSetting() {
  const { t } = useTranslation()
  const schedule = useUiStore((s) => s.cardSchedule)
  return (
    <Panel title={t("settings.cards")}>
      <span className="flex items-center gap-2 text-14">
        {t("fsrs.label")}
        <Segmented
          label={t("fsrs.label")}
          className={TOUCH}
          value={schedule}
          onChange={uiActions.setCardSchedule}
          options={CARD_SCHEDULES.map((value) => ({ value, label: t(`fsrs.${value}`) }))}
        />
      </span>
      <p className="mt-2 text-12 text-faint">{t("fsrs.hint")}</p>
    </Panel>
  )
}

/** Android app only: a browser tab cannot wake the phone */
function ReminderSetting() {
  const { t } = useTranslation()
  const reminder = useUiStore((s) => s.reminder)
  const timeId = useId()
  const [denied, setDenied] = useState(false)

  // Notifications may have been blocked in Android's settings since the reminder was turned on
  useEffect(() => {
    if (!reminder.on) return
    let live = true
    notificationsAllowed(false).then(
      (allowed) => live && setDenied(!allowed),
      () => {}
    )
    return () => {
      live = false
    }
  }, [reminder.on])

  async function turn(on: boolean) {
    if (!on) {
      uiActions.setReminder({ on: false })
      setDenied(false)
      await cancelReminder().catch(() => {})
      return
    }
    // Android 13+ asks the user here; reminder-sync.tsx schedules once it is on
    const allowed = await notificationsAllowed(true).catch(() => false)
    setDenied(!allowed)
    if (allowed) uiActions.setReminder({ on: true })
  }

  return (
    <Panel title={t("settings.reminder")}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-14">
          <Checkbox checked={reminder.on} onCheckedChange={(on) => void turn(on === true)} />
          {t("reminder.on")}
        </label>
        <span className="flex items-center gap-2">
          <label htmlFor={timeId} className="text-13 text-muted-foreground">
            {t("reminder.time")}
          </label>
          <input
            id={timeId}
            type="time"
            className={cn(INPUT, "w-auto text-13 max-md:h-11")}
            value={reminder.time}
            onChange={(e) => {
              if (parseTime(e.target.value)) uiActions.setReminder({ time: e.target.value })
            }}
          />
        </span>
      </div>
      {denied && (
        <p role="status" className="mt-2 text-13 text-warn">
          {t("reminder.denied")}
        </p>
      )}
      <p className="mt-2 text-12 text-faint">{t("reminder.hint")}</p>
    </Panel>
  )
}

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const content = useContent()
  const lang = useLang()
  const theme = useThemeStore((s) => s.theme)
  const status = useSyncStore((s) => s.status)
  const codeLang = useUiStore((s) => s.codeLang)
  const fileInput = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<ImportResult | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  async function pickFile(file: File | undefined) {
    if (!file) return
    try {
      setPendingImport(await readImportFile(file, notebookActions.get(), content, lang, codeLang))
    } catch (err) {
      toast.error(t("error.import", { message: errorText(err, t) }))
    }
  }

  return (
    <>
      <PageHeader title={t("nav.settings")} />
      <div className="flex max-w-180 flex-col gap-5">
        <Panel title={t("settings.look")}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <span className="flex items-center gap-2 text-14">
              {t("theme.switch")}
              <Segmented
                label={t("theme.switch")}
                value={theme}
                onChange={setTheme}
                options={THEMES.map((value) => ({ value, label: t(`theme.${value}`) }))}
              />
            </span>
            <span className="flex items-center gap-2 text-14">
              {t("lang.switch")}
              <Segmented
                label={t("lang.switch")}
                value={readLang(i18n.resolvedLanguage)}
                onChange={(code) => void i18n.changeLanguage(code)}
                options={LANGUAGES.map((l) => ({ value: l.code, label: l.label, title: l.name }))}
              />
            </span>
          </div>
          <p className="mt-2 text-12 text-faint">{t("settings.langHint")}</p>
        </Panel>

        <ReadingSetting />

        <Panel title={t("settings.plan")}>
          <DailyBudgetSelect />
          <p className="mt-2 text-12 text-faint">{t("settings.planHint")}</p>
        </Panel>

        {remindersAvailable() && <ReminderSetting />}

        <CardScheduleSetting />

        <Panel title={t("settings.sync")}>
          <SyncStatusLine />
          {BUTTON_STATUSES.has(status) && (
            <Button className="mt-3" onClick={() => void driveSync.connect()}>
              {status === "login" ? t("sync.connect") : t("sync.retry")}
            </Button>
          )}
        </Panel>

        <ConflictList />

        <Panel title={t("settings.data")}>
          <p className="mb-3 text-13 text-muted-foreground">{t("settings.dataHint")}</p>
          <div className="flex flex-wrap gap-2">
            {/* The Android WebView cannot download files; there the Drive file is the backup */}
            {!isNativeApp() && (
              <Button variant="outline" onClick={() => downloadNotebook(notebookActions.get())}>
                {t("settings.export")}
              </Button>
            )}
            <Button variant="outline" onClick={() => fileInput.current?.click()}>
              {t("settings.import")}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ""
                void pickFile(file)
              }}
            />
            <Button variant="destructive" className="ml-auto" onClick={() => setConfirmReset(true)}>
              {t("settings.reset")}
            </Button>
          </div>
        </Panel>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        onOpenChange={(open) => !open && setPendingImport(null)}
        title={t("confirm.importTitle")}
        description={
          pendingImport?.kind === "progress" ? t("confirm.importOld") : t("confirm.import")
        }
        action={t("confirm.importAction")}
        onConfirm={() => {
          if (pendingImport) notebookActions.replace(pendingImport.doc)
          toast.success(t("toast.imported"))
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title={t("confirm.resetTitle")}
        description={t("confirm.reset")}
        action={t("confirm.resetAction")}
        destructive
        onConfirm={() => notebookActions.resetAll()}
      />
    </>
  )
}
