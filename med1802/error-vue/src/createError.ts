import { type App } from 'vue'
import {
  ERROR_STRATEGY_PROVIDER_KEY,
  type ErrorDefinition,
  type ErrorStrategyContext,
  type ExposeErrorDefinition,
  type OnErrorDefinition,
} from './plugin.types'

function createError(definition: ErrorDefinition) {
  return {
    install: (app: App) => {
      const context: ErrorStrategyContext = {
        fallbackHandler: () => {},
        message: (error) => error.message ?? 'Unknown error',
        definitions: {},
      }

      definition({
        when(serverStatus, define) {
          if (!context.definitions[serverStatus]) {
            context.definitions[serverStatus] = {
              on: {},
              expose: [],
            }
          }

          define({
            on({ code, handler }: OnErrorDefinition) {
              const handlers = (context.definitions[serverStatus]!.on[code] ??= [])
              handlers.push({ handler })
            },
            expose({ code }: ExposeErrorDefinition) {
              const expose = context.definitions[serverStatus]!.expose
              expose.push(code)
              context.definitions[serverStatus]!.expose = [...new Set(expose)]
            },
          })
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
