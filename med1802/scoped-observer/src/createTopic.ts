import type {
  CreateTopicOptions,
  EventsByKey,
  Topic,
} from './types'
import { createDispatch } from './topic/createDispatch'
import { createMiddleware } from './topic/createMiddleware'
import { createSubscribe } from './topic/createSubscribe'

function createTopic({ target, config }: CreateTopicOptions): Topic {
  const historyStack = config?.historyStack ?? 10
  const beforeDispatch = config?.beforeDispatch ?? (() => { })
  const events: EventsByKey = {}

  const mid = createMiddleware()
  const sub = createSubscribe({
    target,
    events,
    getSlot: mid.getSlot,
  })
  const dis = createDispatch({
    target,
    events,
    historyStack,
    beforeDispatch,
    hasSubscribers: sub.hasSubscribers,
    runMiddlewares: mid.run,
    resetMiddlewares: mid.reset,
  })

  return {
    dispatch: dis.dispatch,
    subscribe: sub.subscribe,
    middleware: mid.middleware,
    destroy() {
      sub.destroy()
      mid.clear()
      for (const key of Object.keys(events)) {
        delete events[key]
      }
    },
  }
}

export { createTopic }
