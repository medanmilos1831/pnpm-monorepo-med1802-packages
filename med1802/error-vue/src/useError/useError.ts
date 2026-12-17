import { reactive, ref } from 'vue'
import { FieldErrorComponent } from './components/FieldError'
import { NonFieldErrorComponent } from './components/NonFieldError'
import { errorHandler } from './errorHandler'
import type { ClassifiedApiErrors, ErrorClient, FieldErrors, NonFieldErrorItem } from './client.types'

function useError(): ErrorClient {
  const classifiedErrors: ClassifiedApiErrors = {
    fieldErrors: reactive<FieldErrors>({}),
    nonField: ref<NonFieldErrorItem[]>([]),
    reset() {
      Object.keys(this.fieldErrors).forEach((key) => {
        delete this.fieldErrors[key]
      })
      this.nonField.value = []
    },
  }

  return {
    handler: errorHandler({ classifiedErrors }),
    Errors: {
      Field: FieldErrorComponent({ fieldErrors: classifiedErrors.fieldErrors }),
      NonField: NonFieldErrorComponent({ nonFieldErrors: classifiedErrors.nonField }),
    },
  }
}

export { useError }
