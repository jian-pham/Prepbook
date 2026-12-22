import { useMemo } from "react"
import { prepareBlock } from "./block"
import { Player } from "./player"
import { VizProblemBox } from "./problem"

/**
 * A ```viz block of a lesson, lazy-loaded by the Markdown renderer. The block holds
 * `key: value` lines (see block.ts): `scene` (required), `input`, `predict`, and the scene's
 * parameters. A block that cannot be drawn (unknown scene, bad input) shows why, in a box.
 */
export default function VizBlock({ source }: { source: string }) {
  const block = useMemo(() => prepareBlock(source), [source])
  if (!block.ok) return <VizProblemBox problem={block.problem} source={source} />
  return (
    <Player
      key={source}
      scene={block.value.scene}
      initial={block.value.run}
      predict={block.value.predict}
    />
  )
}
