import type { ComputedRef, Ref } from 'vue'

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

/** Flattened reactive bag lifecycle mirrors into (unwrapped ref values). */
export type ParamsState = Record<string, unknown>

/** What defineState factories must return: named refs. */
export type ParamsStateSources = Record<string, Ref<unknown>>

export type ParamsStateFactory = () => ParamsStateSources

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

/** Payload passed into effect callbacks when a watched key changes. */
export type ParamsEffectParams = {
  key: string
  current: unknown
  previous: unknown
  state: ParamsState
  /** Effect group from the module that wrote this key. */
  id?: string
}

/** Effect is a signal: mutate service refs in the callback; shared state follows via defineState watches. */
export type ParamsEffectCallback = (params: ParamsEffectParams) => void

export type ParamsEffectConfig = {
  watch: string[]
  run: ParamsEffectCallback
}

/**
 * Effect filter.
 * - no `id` and no `props` (or `{}`): re-run on every state change
 * - `id` only: re-run when event carries that effect group id
 * - `props` only: re-run when event key is in the list
 * - both: `id` AND key in `props`
 */
export type ParamsEffectDeps = {
  /** Effect group from module `defineId` — not a state/URL namespace. */
  id?: string
  props?: string[]
}

/** Registered start-time effect listener. */
export type ParamsEffectEntry = {
  run: ParamsEffectCallback
  deps: ParamsEffectDeps
}

// ---------------------------------------------------------------------------
// Install API (what modules receive in install)
// ---------------------------------------------------------------------------

/** URL slice for this module — only keys it defined via defineState. */
export type ParamsOnLoadCallback = (url: Record<string, unknown>) => void

export type ParamsInstallApi = {
  onLoad: (callback: ParamsOnLoadCallback) => void
  onPop: (callback: ParamsOnLoadCallback) => void
  defineState: (callback: ParamsStateFactory) => void
  /**
   * Effect group label for this module context (last call wins).
   * Attached to setState/effect events only — does not affect state keys.
   */
  defineId: (id: string) => void
}


export type ParamsModule = {
  install: (api: ParamsInstallApi) => void
}

// ---------------------------------------------------------------------------
// Context / setups (internal wiring between context and lifecycle)
// ---------------------------------------------------------------------------

export type ParamsSetStateInput = {
  key: string
  value: unknown
  /** Defaults to `true` (skip effects). Pass `false` to run effect listeners. */
  preventEffect?: boolean
  /** Effect group label — does not affect the state key. */
  id?: string
}

export type ParamsOnPopStateCallback = (scope: Record<string, unknown>) => void

export type ParamsUrlManager = {
  updateUrl: (params: Record<string, any>, managedKeys?: string[]) => Promise<unknown>
  clearUrl: (keys?: string[]) => Promise<unknown>
  destroy: (keys?: string[]) => Promise<unknown> | undefined
  readonly windowSearch: Record<string, any>
  readonly scope: Record<string, any>
  readonly scopeFromWindow: Record<string, any>
}

export type ParamsSetup = () => () => void

export type ParamsContext = {
  kit: ParamsInstallApi
  setup: ParamsSetup
}

// ---------------------------------------------------------------------------
// Started instance (what start() returns)
// ---------------------------------------------------------------------------

export type ParamsSelectCallback<T = any> = (state: ParamsState) => T

/** API exposed inside the start() setup; call useEffect N times here. */
export type ParamsStartContext = {
  useEffect: (callback: ParamsEffectCallback, deps?: ParamsEffectDeps) => void
}

/** Optional setup run before lifecycle watches start. */
export type ParamsStartSetup = (ctx: ParamsStartContext) => void

/** What start() returns. */
export type ParamsInstance = {
  select: <T>(callback: ParamsSelectCallback<T>) => ComputedRef<T>
}

/** What useQueryParams() and use() return; use() is chainable. */
export type ParamsApi = {
  use: (module: ParamsModule) => ParamsApi
  start: (setup?: ParamsStartSetup) => ParamsInstance
}

/** Instance config passed to useQueryParams(). */
export type ParamsConfig = {
  /** Optional URL / instance scope id. */
  id?: string
  /** When true (default), lifecycle state is written to the URL. */
  sync?: boolean
  /** When true (default), clear managed URL keys on unmount. */
  clearOnUnmount?: boolean
  /** Keys stripped from the URL. Defaults to `[]`. */
  omit?: string[]
  /** Navigation mode. Defaults to `'push'`. */
  history?: ParamsUrlHistory
}

export type ParamsUrlHistory = 'push' | 'replace'

/** Runtime URL sync config consumed by createUrlManager. */
export type ParamsUrlConfigValue = {
  sync: boolean
  /** Optional URL scope id. Defaults to `null`. */
  id?: string | null
  /** Keys stripped from the URL. Defaults to `[]`. */
  omit?: string[]
  /** Navigation mode. Defaults to `'push'`. */
  history?: ParamsUrlHistory
  /** Defaults to `true`. */
  clearOnUnmount?: boolean
}
