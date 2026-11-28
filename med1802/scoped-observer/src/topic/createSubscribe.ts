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
  const subscribers: Unsubscribe[] = []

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
        const index = subscribers.indexOf(unsubscribe)
        if (index !== -1) {
          subscribers.splice(index, 1)
        }
      }

      subscribers.push(unsubscribe)
      return unsubscribe
    },

    destroy() {
      for (const unsubscribe of [...subscribers]) {
        unsubscribe()
      }
    },
  }
}

export { createSubscribe }
export type SubscribeApi = ReturnType<typeof createSubscribe>
