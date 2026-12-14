import {
  createObserver,
  type DispatchParams,
  type MiddlewareParams,
  type Observer,
  type ObserverApi,
  type SubscribeParams,
} from '@med1802/scoped-observer'
import { inject, onBeforeUnmount, type App, type InjectionKey } from 'vue'

const OBSERVER_KEY: InjectionKey<Observer> = Symbol('observer')

const OBSERVER_NOT_INSTALLED =
  '[scoped-observer/vue] Observer plugin is not installed. Call app.use(createObserverVue(...)) before using useSubscribe / useDispatch / useMiddleware.'

function createObserverVue(init: (api: ObserverApi) => void) {
  const observer = createObserver(init)
  return {
    install(app: App) {
      app.provide(OBSERVER_KEY, observer)
    },
  }
}

function useObserver(): Observer {
  const observer = inject(OBSERVER_KEY)
  if (!observer) {
    throw new Error(OBSERVER_NOT_INSTALLED)
  }
  return observer
}

function useSubscribe(params: SubscribeParams) {
  const observer = useObserver()
  const unsubscribe = observer.subscribe(params)
  onBeforeUnmount(() => {
    unsubscribe()
  })
}

function useDispatch(): (params: DispatchParams) => void {
  return useObserver().dispatch
}

function useMiddleware(params: MiddlewareParams) {
  const observer = useObserver()
  const unsubscribe = observer.middleware(params)
  onBeforeUnmount(() => {
    unsubscribe()
  })
}

export {
  createObserverVue,
  useObserver,
  useSubscribe,
  useDispatch,
  useMiddleware,
  OBSERVER_KEY,
}
export type { Observer as ObserverClient }
