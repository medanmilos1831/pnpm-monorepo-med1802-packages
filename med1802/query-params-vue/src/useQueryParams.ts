import { onUnmounted } from 'vue'
import { createContext } from './createContext'
import { createSys } from './createSys'
import type {
  ParamsApi,
  ParamsConfig,
  ParamsInstance,
  ParamsModule,
  ParamsStartSetup,
} from './types'

export const useQueryParams = (config: ParamsConfig = {}): ParamsApi => {
  const sys = createSys(config)

  function use(module: ParamsModule): ParamsApi {
    const { kit, setup } = createContext(sys)
    module.install(kit)
    sys.setups.push(setup)
    return { use, start }
  }

  function start(setup?: ParamsStartSetup): ParamsInstance {
    setup?.({ useEffect: sys.useEffect })
    /**
     * Runs each module's `setup()` and collects the results.
     * Every `setup()` returns an unsubscribe fn, so this is `Array<() => void>`
     * (one per module), called on unmount to stop the watchers.
     */
    sys.cleanups = sys.setups.map((setup) => {
      const destroy = setup()
      return destroy
    })
    return { select: sys.select }
  }

  onUnmounted(() => {
    sys.cleanups.forEach((cleanup) => cleanup())
    sys.cleanups = []
    sys.destroy(Object.keys(sys.state))
  })

  return { use, start }
}
