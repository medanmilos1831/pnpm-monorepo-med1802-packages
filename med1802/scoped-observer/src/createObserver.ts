import { createClient } from './createClient'
import { createSys } from './createSys'
import type { Observer, ObserverApi } from './types'

function createObserver(init: (api: ObserverApi) => void): Observer {
  const sys = createSys()
  init(sys.api)
  return createClient(sys)
}

export { createObserver }