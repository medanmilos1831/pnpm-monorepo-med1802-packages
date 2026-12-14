import { inject } from 'vue'
import {
  ERROR_STRATEGY_PROVIDER_KEY,
  type ApiError,
  type ServerErrorContext,
} from '../../plugin.types'
import type { ClassifiedApiErrors } from '../client.types'

const ERROR_NOT_INSTALLED =
  '[error-vue] Error plugin is not installed. Call app.use(createError(...)) before using useError().'

function serverErrorHandler({ classifiedErrors }: { classifiedErrors: ClassifiedApiErrors }) {
  const ERROR_STRATEGY = inject(ERROR_STRATEGY_PROVIDER_KEY)
  if (!ERROR_STRATEGY) {
    throw new Error(ERROR_NOT_INSTALLED)
  }

  return (error: ApiError, context?: ServerErrorContext) => {
    classifiedErrors.reset()

    const apiErrors = Array.isArray(error?.errors) ? error.errors : []

    apiErrors.forEach((e) => {
      const on = ERROR_STRATEGY.on[error.status]?.[e.code]
      const expose = ERROR_STRATEGY.expose[error.status]?.[e.code]

      if (!on && !expose) {
        ERROR_STRATEGY.fallbackHandler()
        return
      }

      if (on) {
        classifiedErrors.on.push(() => on.handler({ error: e, context }))
      }

      if (expose) {
        const fieldName = e.context?.field
        if (typeof fieldName === 'string') {
          classifiedErrors.expose.fieldErrors[fieldName] = {
            code: e.code,
            type: e.type,
            field: fieldName,
            value: e.context?.value,
            get message() {
              return ERROR_STRATEGY.message(e)
            },
          }
          return
        }

        classifiedErrors.expose.nonField.value.push({
          code: e.code,
          type: e.type,
          get message() {
            return ERROR_STRATEGY.message(e)
          },
        })
      }
    })

    classifiedErrors.on.forEach((handler) => handler())
  }
}

export { serverErrorHandler }
