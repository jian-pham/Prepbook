import { useEffect, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"

const PAD_Y = "0.5rem" // py-2 of the code, so a highlight bar sits on its line

/** Shiki's lines for the code, loaded lazily like components/code-block.tsx; plain text until then */
function useHighlighted(code: string): ReactNode | null {
  const [result, setResult] = useState<{ code: string; node: ReactNode } | null>(null)
  useEffect(() => {
    let cancelled = false
    import("@/lib/highlight")
      .then(({ highlight }) => highlight(code, "java"))
      .then((node) => {
        if (!cancelled && node) setResult({ code, node })
      })
      .catch(() => {}) // plain text is a fine fallback
    return () => {
      cancelled = true
    }
  }, [code])
  return result?.code === code ? result.node : null
}

/**
 * The scene's Java code in the app's editor look (line numbers, Light+ / Dark+), with the lines
 * the current step ran behind a highlight bar. The bars sit in the scrolling box, under the
 * text, so they stay on their lines when the code scrolls sideways.
 */
export function CodePanel({ code, lines }: { code: string; lines: number[] }) {
  const { t } = useTranslation()
  const highlighted = useHighlighted(code)
  const count = code.split("\n").length
  const active = new Set(lines)

  return (
    <figure
      aria-label={t("viz.code")}
      className="flex min-w-0 self-start overflow-hidden rounded-md border bg-code font-mono text-12 leading-[1.6]"
    >
      <pre aria-hidden className="shrink-0 py-2 pr-3 pl-3 text-right text-gutter select-none">
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            className={cn("block transition-colors", active.has(i + 1) && "font-bold text-link")}
          >
            {i + 1}
          </span>
        ))}
      </pre>
      <div className="min-w-0 flex-1 overflow-x-auto">
        <div className="relative w-max min-w-full py-2 pr-4">
          <AnimatePresence initial={false}>
            {lines
              .filter((line) => line >= 1 && line <= count)
              .map((line) => (
                <motion.div
                  key={line}
                  aria-hidden
                  className="absolute inset-x-0 bg-info-bg"
                  style={{ top: `calc(${PAD_Y} + ${(line - 1) * 1.6}em)`, height: "1.6em" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                />
              ))}
          </AnimatePresence>
          <pre className="relative text-code-foreground">
            <code className="shiki-code">{highlighted ?? code}</code>
          </pre>
        </div>
      </div>
    </figure>
  )
}
