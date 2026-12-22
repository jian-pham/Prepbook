import { readParams, runScene, type Result, type Run } from "./run"
import { SCENES } from "./scenes"
import type { Scene } from "./types"

/**
 * What a ```viz block says, one `key: value` per line:
 *
 *     scene: sliding-window-longest     required, an id from scenes/index.ts
 *     input: abcbdab                    optional, the scene's default otherwise
 *     predict: false                    optional, "Guess first" starts on (true) by default
 *     target: 7                         any other key is a parameter of the scene
 *
 * Blank lines and lines starting with # are skipped.
 */
export interface VizSpec {
  scene: string
  input?: string
  predict: boolean
  params: Record<string, string>
}

export function parseVizSource(source: string): Result<VizSpec> {
  let scene: string | undefined
  let input: string | undefined
  let predict = true
  const params: Record<string, string> = {}
  const lines = source.split(/\r?\n/)
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const match = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line)
    if (!match) return { ok: false, problem: { kind: "badLine", line: i + 1, text: line } }
    const key = match[1]!.toLowerCase()
    const value = match[2]!.trim()
    if (key === "scene") scene = value
    else if (key === "input") input = value
    else if (key === "predict") {
      if (!/^(true|false)$/i.test(value)) {
        return { ok: false, problem: { kind: "badPredict", value } }
      }
      predict = value.toLowerCase() === "true"
    } else params[key] = value
  }
  if (!scene) return { ok: false, problem: { kind: "noScene" } }
  return { ok: true, value: { scene, input, predict, params } }
}

export interface VizBlockData {
  scene: Scene
  run: Run
  predict: boolean
}

/** A block ready to play: its scene found, its parameters read and its input traced */
export function prepareBlock(
  source: string,
  scenes: Record<string, Scene> = SCENES
): Result<VizBlockData> {
  const spec = parseVizSource(source)
  if (!spec.ok) return spec
  const scene = Object.hasOwn(scenes, spec.value.scene) ? scenes[spec.value.scene] : undefined
  if (!scene) return { ok: false, problem: { kind: "unknownScene", id: spec.value.scene } }
  const params = readParams(scene, spec.value.params)
  if (!params.ok) return params
  const run = runScene(scene, spec.value.input ?? scene.input.default, params.value)
  if (!run.ok) return run
  return { ok: true, value: { scene, run: run.value, predict: spec.value.predict } }
}
