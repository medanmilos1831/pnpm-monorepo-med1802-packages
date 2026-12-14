import { type App } from 'vue'
import {
  ERROR_STRATEGY_PROVIDER_KEY,
  type ErrorDefinition,
  type ErrorStrategyContext,
  type ExposeErrorDefinition,
  type OnErrorDefinition,
  type WhenApi,
} from './plugin.types'

function createError(definition: ErrorDefinition) {
  return {
    install: (app: App) => {
      const context: ErrorStrategyContext = {
        expose: {},
        on: {},
        fallbackHandler: () => {},
        message: (error) => error.message ?? error.code,
      }

      definition({
        when(serverStatus, define) {
          const api: WhenApi = {
            expose({ code }: ExposeErrorDefinition) {
              const errors = (context.expose[serverStatus] ??= {})
              errors[code] = true
            },
            on({ code, handler }: OnErrorDefinition) {
              const handlers = (context.on[serverStatus] ??= {})
              handlers[code] = { handler }
            },
          }

          define(api)
        },
        fallback(handler) {
          context.fallbackHandler = handler
        },
        message(handler) {
          context.message = handler
        },
      })

      app.provide(ERROR_STRATEGY_PROVIDER_KEY, context)
    },
  }
}

export { createError }
