import {
  Tracer,
  type Frame,
  type Localized,
  type ParamSpec,
  type Params,
  type Scene,
} from "./types"

/** Why a ```viz block or an edited input cannot be drawn; the player shows it through i18n */
export type VizProblem =
  | { kind: "noScene" }
  | { kind: "unknownScene"; id: string }
  | { kind: "badLine"; line: number; text: string }
  | { kind: "badPredict"; value: string }
  | { kind: "unknownKey"; key: string; scene: string }
  | { kind: "badParam"; name: string; min: number; max: number }
  | { kind: "badInput"; text: string; hint: Localized }
  | { kind: "invalidInput"; reason: Localized }
  | { kind: "traceFailed"; message: string }

/** A scene run on one input: the frames to play, and the input written back as normal text */
export interface Run {
  text: string
  params: Params
  frames: Frame[]
}

export type Result<T> = { ok: true; value: T } | { ok: false; problem: VizProblem }

export const paramSpecs = (scene: Scene): [string, ParamSpec][] =>
  Object.entries(scene.params ?? {})

export const defaultParams = (scene: Scene): Params =>
  Object.fromEntries(paramSpecs(scene).map(([key, spec]) => [key, spec.default]))

/**
 * Reads parameter text (from the block or the player's boxes) over the scene's defaults.
 * A key the scene does not have is a problem, so a typo in a lesson shows instead of being
 * silently ignored.
 */
export function readParams(scene: Scene, given: Record<string, string>): Result<Params> {
  const specs = scene.params ?? {}
  const params = defaultParams(scene)
  for (const [key, text] of Object.entries(given)) {
    const spec = specs[key]
    if (!spec) return { ok: false, problem: { kind: "unknownKey", key, scene: scene.id } }
    const value = /^\s*-?\d+\s*$/.test(text) ? Number(text) : NaN
    if (!Number.isInteger(value) || value < spec.min || value > spec.max) {
      return {
        ok: false,
        problem: { kind: "badParam", name: spec.label ?? key, min: spec.min, max: spec.max },
      }
    }
    params[key] = value
  }
  return { ok: true, value: params }
}

/** Parses, checks and traces an input. Never throws: a failing scene becomes a problem. */
export function runScene(scene: Scene, text: string, params: Params): Result<Run> {
  const value = scene.input.parse(text)
  if (value === null) {
    return { ok: false, problem: { kind: "badInput", text, hint: scene.input.hint } }
  }
  const reason = scene.input.validate(value, params)
  if (reason) return { ok: false, problem: { kind: "invalidInput", reason } }
  const tracer = new Tracer()
  try {
    scene.trace(value, tracer, params)
  } catch (error) {
    return {
      ok: false,
      problem: { kind: "traceFailed", message: error instanceof Error ? error.message : "?" },
    }
  }
  if (tracer.frames.length === 0) {
    return { ok: false, problem: { kind: "traceFailed", message: "no frames" } }
  }
  return { ok: true, value: { text: scene.input.format(value), params, frames: tracer.frames } }
}
