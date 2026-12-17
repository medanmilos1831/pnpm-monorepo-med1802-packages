import { inject } from 'vue'
import {
  ERROR_STRATEGY_PROVIDER_KEY,
  ErrorSource,
  type ApiError,
  type ServerErrorContext,
} from '../plugin.types'
import type { ClassifiedApiErrors } from './client.types'

function errorHandler({ classifiedErrors }: { classifiedErrors: ClassifiedApiErrors }) {
  const ERROR_STRATEGY = inject(ERROR_STRATEGY_PROVIDER_KEY)

  return (error: ApiError, context?: ServerErrorContext) => {
    classifiedErrors.reset()

    const apiErrors = Array.isArray(error?.errors) ? error.errors : []

    if (error.source === ErrorSource.CLIENT) {
      apiErrors.forEach((e) => {
        const fieldName = e.context?.field
        // Form/schema messages are already localized — don't map through apiErrors.
        if (typeof fieldName === 'string') {
          classifiedErrors.fieldErrors[fieldName] = {
            code: e.code,
            type: e.type,
            field: fieldName,
            value: e.context?.value,
            get message() {
              return e.message
            },
          }
          return
        }

        classifiedErrors.nonField.value.push({
          code: e.code,
          type: e.type,
          get message() {
            return e.message ?? ''
          },
        })
      })
      return
    }

    if (error.status == null) {
      ERROR_STRATEGY!.fallbackHandler()
      return
    }

    apiErrors.forEach((e) => {
      const statusDefinition = ERROR_STRATEGY?.definitions[error.status!]
      const onHandlers = statusDefinition?.on[e.code] ?? []
      const isExposed = statusDefinition?.expose.includes(e.code) ?? false

      if (!onHandlers.length && !isExposed) {
        ERROR_STRATEGY!.fallbackHandler()
        return
      }

      onHandlers.forEach(({ handler }) => {
        handler({ error: e, context })
      })

      if (isExposed) {
        const fieldName = e.context?.field
        if (typeof fieldName === 'string') {
          classifiedErrors.fieldErrors[fieldName] = {
            code: e.code,
            type: e.type,
            field: fieldName,
            value: e.context?.value,
            get message() {
              return ERROR_STRATEGY!.message(e)
            },
          }
          return
        }

        classifiedErrors.nonField.value.push({
          code: e.code,
          type: e.type,
          get message() {
            return ERROR_STRATEGY!.message(e)
          },
        })
      }
    })
  }
}

export { errorHandler }
