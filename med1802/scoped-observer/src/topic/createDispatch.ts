import type {
  BeforeDispatchHandler,
  EventsByKey,
  TopicDispatchParams,
} from '../types'

type CreateDispatchOptions = {
  target: EventTarget
  events: EventsByKey
  historyStack: number
  beforeDispatch: BeforeDispatchHandler
  hasSubscribers: (key: string) => boolean
  runMiddlewares: (key: string) => boolean
  resetMiddlewares: (key: string) => void
}

function createDispatch({
  target,
  events,
  historyStack,
  beforeDispatch,
  hasSubscribers,
  runMiddlewares,
  resetMiddlewares,
}: CreateDispatchOptions) {
  return {
    dispatch(params: TopicDispatchParams) {
      try {
        let prevented = false
        beforeDispatch({
          key: params.key,
          payload: params.payload,
          src: params.src,
          preventDefault() {
            prevented = true
          },
        })
        if (prevented) {
          return
        }

        // No live listeners → skip middleware (slot is live-only)
        if (hasSubscribers(params.key) && runMiddlewares(params.key)) {
          return
        }

        const stack = events[params.key] ?? (events[params.key] = [])
        stack.push({
          key: params.key,
          payload: params.payload,
          src: params.src,
          at: Date.now(),
        })
        if (stack.length > historyStack) {
          stack.splice(0, stack.length - historyStack)
        }

        target.dispatchEvent(
          new CustomEvent(params.key, {
            detail: { payload: params.payload, src: params.src },
          }),
        )
      } finally {
        resetMiddlewares(params.key)
      }
    },
  }
}

export { createDispatch }
export type DispatchApi = ReturnType<typeof createDispatch>
