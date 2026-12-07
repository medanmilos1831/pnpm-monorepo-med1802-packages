import type {
  ParamsEffectCallback,
  ParamsEffectDeps,
  ParamsEffectEntry,
  ParamsEffectParams,
} from './types'

function matches(deps: ParamsEffectDeps, event: Pick<ParamsEffectParams, 'key' | 'id'>) {
  const hasId = deps.id != null
  const hasProps = (deps.props?.length ?? 0) > 0

  if (!hasId && !hasProps) return true
  if (hasId && event.id !== deps.id) return false
  if (hasProps && !deps.props!.includes(event.key)) return false
  return true
}

/** Registry of start-time effect listeners, filtered by `deps` on each run. */
function createEffects() {
  const entries: ParamsEffectEntry[] = []

  function useEffect(callback: ParamsEffectCallback, deps: ParamsEffectDeps = {}) {
    entries.push({ run: callback, deps })
  }

  function run(payload: ParamsEffectParams) {
    entries.forEach((effect) => {
      if (matches(effect.deps, payload)) effect.run(payload)
    })
  }

  return { useEffect, run }
}

export { createEffects }
