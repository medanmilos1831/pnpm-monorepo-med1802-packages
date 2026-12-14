import {
  createObserver,
  type DispatchParams,
  type MiddlewareParams,
  type Observer,
  type ObserverApi,
  type SubscribeParams,
} from '@med1802/scoped-observer'
import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react'

const ObserverContext = createContext<Observer | null>(null)

const OBSERVER_NOT_INSTALLED =
  '[scoped-observer/react] Observer provider is not installed. Wrap the tree with createObserverReact(...) before using useSubscribe / useDispatch / useMiddleware.'

function createObserverReact(init: (api: ObserverApi) => void) {
  const observer = createObserver(init)

  function ObserverProvider({ children }: { children: ReactNode }) {
    return createElement(ObserverContext.Provider, { value: observer }, children)
  }

  return ObserverProvider
}

function useObserver(): Observer {
  const observer = useContext(ObserverContext)
  if (!observer) {
    throw new Error(OBSERVER_NOT_INSTALLED)
  }
  return observer
}

function useSubscribe(params: SubscribeParams) {
  const observer = useObserver()
  const { channel, topic, type, history, callback } = params
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    const unsubscribe = observer.subscribe({
      channel,
      topic,
      type,
      history,
      callback: (event) => callbackRef.current(event),
    })
    return () => {
      unsubscribe()
    }
  }, [observer, channel, topic, type, history])
}

function useDispatch(): (params: DispatchParams) => void {
  return useObserver().dispatch
}

function useMiddleware(params: MiddlewareParams) {
  const observer = useObserver()
  const { channel, topic, type, handler } = params
  const handlerRef = useRef(handler)
  handlerRef.current = handler

  useEffect(() => {
    const unsubscribe = observer.middleware({
      channel,
      topic,
      type,
      handler: (event) => handlerRef.current(event),
    })
    return () => {
      unsubscribe()
    }
  }, [observer, channel, topic, type])
}

export {
  createObserverReact,
  useObserver,
  useSubscribe,
  useDispatch,
  useMiddleware,
  ObserverContext,
}
export type { Observer as ObserverClient }
