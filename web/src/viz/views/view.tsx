import type { View } from "../types"
import { ArrayView } from "./array-view"
import { MapView, VarsView } from "./chip-views"
import { GraphView } from "./graph-view"
import { GridView } from "./grid-view"
import { ListView } from "./list-view"
import { QueueView, StackView } from "./sequence-views"
import { TableView } from "./table-view"
import { TreeView } from "./tree-view"

/** Draws one view of a frame by its kind */
export function ViewOf({ view }: { view: View }) {
  switch (view.kind) {
    case "array":
      return <ArrayView data={view} />
    case "map":
      return <MapView data={view} />
    case "vars":
      return <VarsView data={view} />
    case "stack":
      return <StackView data={view} />
    case "queue":
      return <QueueView data={view} />
    case "list":
      return <ListView data={view} />
    case "grid":
      return <GridView data={view} />
    case "tree":
      return <TreeView data={view} />
    case "graph":
      return <GraphView data={view} />
    case "table":
      return <TableView data={view} />
  }
}
