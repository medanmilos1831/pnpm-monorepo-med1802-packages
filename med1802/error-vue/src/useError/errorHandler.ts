import { inject } from 'vue'
import {
  ERROR_STRATEGY_PROVIDER_KEY,
  type ApiError,
  type ApiErrorItem,
  type ServerErrorContext,
} from '../plugin.types'
import type { ClassifiedApiErrors } from './client.types'

function errorHandler({ classifiedErrors }: { classifiedErrors: ClassifiedApiErrors }) {
  const strategy = inject(ERROR_STRATEGY_PROVIDER_KEY)

  const classify = (e: ApiErrorItem, message: () => string | undefined) => {
    const field = e.context?.field

    if (typeof field === 'string') {
      classifiedErrors.fieldErrors[field] = {
        code: e.code,
        type: e.type,
        field,
        value: e.context?.value,
        get message() {
          return message()
        },
      }
      return
    }

    classifiedErrors.nonField.value.push({
      code: e.code,
      type: e.type,
      get message() {
        return message() ?? ''
      },
    })
  }

  return (error: ApiError, context?: ServerErrorContext) => {
    classifiedErrors.reset()

    const apiErrors = Array.isArray(error?.errors) ? error.errors : []

    // ─────────────────────────────────────────────────────────────────────────
    // CLIENT — no HTTP status → classify field / non-field errors
    // ─────────────────────────────────────────────────────────────────────────
    if (error.status == null) {
      apiErrors.forEach((e) => classify(e, () => e.message))
      return
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SERVER — HTTP status present → resolve against strategy definitions
    // ─────────────────────────────────────────────────────────────────────────
    const definition = strategy?.definitions[error.status]

    apiErrors.forEach((e) => {
      const onHandlers = definition?.on[e.code] ?? []
      const exposed = definition?.expose.includes(e.code) ?? false

      if (!onHandlers.length && !exposed) {
        strategy!.fallbackHandler()
        return
      }

      onHandlers.forEach(({ handler }) => handler({ error: e, context }))

      if (exposed) {
        classify(e, () => strategy!.message(e))
      }
    })
  }
}

export { errorHandler }
