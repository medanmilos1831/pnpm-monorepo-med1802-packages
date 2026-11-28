import type {
  MiddlewareHandler,
  TopicMiddlewareParams,
  Unsubscribe,
} from '../types'

type MiddlewareItem = {
  isSkipped: boolean
  handler: MiddlewareHandler
}

type MiddlewareGroup = {
  state: unknown
  items: MiddlewareItem[]
}

function createMiddleware() {
  const middlewares: Record<string, MiddlewareGroup> = {}

  return {
    middleware(params: TopicMiddlewareParams): Unsubscribe {
      const item: MiddlewareItem = {
        isSkipped: false,
        handler: params.handler,
      }

      if (!middlewares[params.key]) {
        middlewares[params.key] = {
          state: undefined,
          items: [item],
        }
      } else {
        middlewares[params.key]?.items.push(item)
      }

      const unsubscribe = () => {
        const group = middlewares[params.key]
        if (!group) {
          return
        }
        const index = group.items.indexOf(item)
        if (index !== -1) {
          group.items.splice(index, 1)
        }
        if (group.items.length === 0) {
          delete middlewares[params.key]
        }
      }

      return unsubscribe
    },

    /** @returns true when a mid called break (stop delivery to subscribers) */
    run(key: string): boolean {
      const group = middlewares[key]
      if (!group) {
        return false
      }

      for (const item of group.items) {
        item.isSkipped = false
      }

      let prevented = false

      for (let index = 0; index < group.items.length; index++) {
        const item = group.items[index]
        const previous = group.items[index - 1]

        item?.handler({
          setState(callback) {
            if (item.isSkipped || prevented) {
              return
            }
            group.state = callback(group.state)
          },
          skip() {
            item.isSkipped = true
          },
          break() {
            prevented = true
          },
          prev: previous
            ? { isSkipped: previous.isSkipped }
            : undefined,
        })

        if (prevented) {
          break
        }
      }

      return prevented
    },

    getSlot(key: string) {
      return middlewares[key]?.state
    },

    reset(key: string) {
      const group = middlewares[key]
      if (!group) {
        return
      }
      group.state = undefined
      for (const item of group.items) {
        item.isSkipped = false
      }
    },

    clear() {
      for (const type of Object.keys(middlewares)) {
        delete middlewares[type]
      }
    },
  }
}

export { createMiddleware }
export type MiddlewareApi = ReturnType<typeof createMiddleware>
