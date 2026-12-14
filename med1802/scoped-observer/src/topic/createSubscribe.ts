import type {
  EventsByKey,
  SubscribeEvent,
  TopicSubscribeParams,
  Unsubscribe,
} from '../types'

type CreateSubscribeOptions = {
  target: EventTarget
  events: EventsByKey
  getSlot: (key: string) => unknown
}

function createSubscribe({
  target,
  events,
  getSlot,
}: CreateSubscribeOptions) {
  const subscribers: Record<string, Unsubscribe[]> = {}

  return {
    subscribe(params: TopicSubscribeParams): Unsubscribe {
      const history = params.history ?? 0

      // read-only: never mutate events — trimming is dispatch responsibility
      if (history > 0) {
        const recent = (events[params.key] ?? []).slice(-history)

        for (const stored of recent) {
          // history replay: payload/src only — slot is live-only
          params.callback({
            payload: stored.payload,
            src: stored.src,
          })
        }
      }

      function handler(customEvent: Event) {
        const { payload, src } = (customEvent as CustomEvent<SubscribeEvent>)
          .detail
        params.callback({
          payload,
          src,
          slot: getSlot(params.key),
        })
      }

      target.addEventListener(params.key, handler)

      const unsubscribe = () => {
        target.removeEventListener(params.key, handler)
        const list = subscribers[params.key]
        if (!list) {
          return
        }
        const index = list.indexOf(unsubscribe)
        if (index !== -1) {
          list.splice(index, 1)
        }
        if (list.length === 0) {
          delete subscribers[params.key]
        }
      }

      const list = subscribers[params.key] ?? (subscribers[params.key] = [])
      list.push(unsubscribe)
      return unsubscribe
    },

    hasSubscribers(key: string) {
      return (subscribers[key]?.length ?? 0) > 0
    },

    destroy() {
      for (const list of Object.values(subscribers)) {
        for (const unsubscribe of [...list]) {
          unsubscribe()
        }
      }
    },
  }
}

export { createSubscribe }
export type SubscribeApi = ReturnType<typeof createSubscribe>
