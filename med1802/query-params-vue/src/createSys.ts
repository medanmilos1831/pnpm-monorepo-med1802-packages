import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { createEffects } from './createEffects'
import { createUrlGate } from './createUrlGate'
import { createUrlManager } from './createUrlManager'
import type {
  ParamsConfig,
  ParamsEffectParams,
  ParamsOnPopStateCallback,
  ParamsSelectCallback,
  ParamsSetStateInput,
  ParamsSetup,
  ParamsState,
} from './types'
import { normalizeParams } from './utils'

function createSys(config: ParamsConfig = {}) {
  const state = reactive<ParamsState>({})
  const sync = config.sync ?? true
  const setups: ParamsSetup[] = []
  const popStateListeners: ParamsOnPopStateCallback[] = []
  const cleanups: (() => void)[] = []

  const urlGate = createUrlGate()
  const effects = createEffects()
  const urlManager = createUrlManager({
    sync,
    id: config.id,
    clearOnUnmount: config.clearOnUnmount,
    omit: config.omit,
    history: config.history,
  })
  const router = useRouter()
  function onPopState(callback: ParamsOnPopStateCallback) {
    popStateListeners.push(callback)
  }

  function syncUrl() {
    if (!sync || urlGate.applyingFromUrl) return
    urlManager.updateUrl(normalizeParams(state), Object.keys(state))
  }

  function destroy(keys: string[] = []) {
    unlisten()
    popStateListeners.length = 0
    urlManager.destroy(keys)
  }

  function setState({ key, value, preventEffect = true, id: effectId }: ParamsSetStateInput) {
    const previous = state[key]
    state[key] = value
    if (preventEffect || urlGate.applyingFromUrl) return
    const payload: ParamsEffectParams = {
      key,
      current: value,
      previous,
      state: { ...state },
      id: effectId,
    }
    effects.run(payload)
  }

  function select<T>(callback: ParamsSelectCallback<T>) {
    return computed(() => callback(normalizeParams(state)))
  }

  const unlisten = router.options.history.listen((_, __, info) => {
    if (info.type !== 'pop') return
    const scope = urlManager.scopeFromWindow
    urlGate.applyFromUrl(() => popStateListeners.forEach((listener) => listener(scope)))
  })

  return {
    state,
    setups,
    cleanups,
    urlManager,
    urlGate,
    onPopState,
    syncUrl,
    destroy,
    setState,
    useEffect: effects.useEffect,
    select,
  }
}

export type ParamsSys = ReturnType<typeof createSys>

export { createSys }
