import { watch } from 'vue'
import type { ParamsSys } from './createSys'
import type {
  ParamsContext,
  ParamsOnLoadCallback,
  ParamsStateFactory,
} from './types'

export const createContext = (sys: ParamsSys): ParamsContext => {
  const defineStates: ParamsStateFactory[] = []
  const onLoads: ParamsOnLoadCallback[] = []
  const definedKeys: string[] = []
  let id: string | undefined

  function onLoad(callback: ParamsOnLoadCallback) {
    onLoads.push(callback)
  }

  function onPop(callback: ParamsOnLoadCallback) {
    sys.onPopState((params) => {
      const slice = definedKeys.reduce<Record<string, unknown>>((acc, key) => {
        if (params[key] !== undefined) {
          acc[key] = params[key]
        }
        return acc
      }, {})
      callback(slice)
    })
  }

  function defineState(callback: ParamsStateFactory) {
    defineStates.push(callback)
  }

  function defineId(nextId: string) {
    id = nextId
  }

  return {
    kit: {
      onLoad,
      onPop,
      defineState,
      defineId,
    },
    setup() {
      const unsubscribe: Array<() => void> = []

      defineStates.forEach((factory) => {
        const sources = factory()
        for (const [key, source] of Object.entries(sources)) {
          definedKeys.push(key)
          const entry = { key, value: source.value, id, preventEffect: true }
          sys.setState(entry)
          const stop = watch(
            source,
            (current) => {
              sys.setState({ ...entry, value: current, preventEffect: false })
              sys.syncUrl()
            },
            { flush: 'sync', immediate: false },
          )
          unsubscribe.push(stop)
        }
      })

      const scope = sys.urlManager.scope
      const slice = definedKeys.reduce<Record<string, unknown>>((acc, key) => {
        if (scope[key] !== undefined) {
          acc[key] = scope[key]
        }
        return acc
      }, {})
      sys.urlGate.applyFromUrl(() => onLoads.forEach((callback) => callback(slice)))

      return () => {
        unsubscribe.forEach((stop) => stop())
      }
    },
  }
}
