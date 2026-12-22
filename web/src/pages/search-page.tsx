import { useTranslation } from "react-i18next"
import { PageHeader } from "@/components/common/page"
import { PaletteSearch } from "@/components/shell/command-palette"

/**
 * The command palette as a page, for phones (the bottom bar's Search): every note, lesson and
 * command, accents optional. Wide screens open the same results over any screen with Ctrl K.
 */
export function SearchPage() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t("nav.search")} />
      <PaletteSearch variant="page" topicId={null} />
    </>
  )
}
