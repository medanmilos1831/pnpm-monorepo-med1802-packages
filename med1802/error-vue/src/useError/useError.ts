import { reactive, ref } from 'vue'
import { FieldErrorComponent } from './components/FieldError/FieldError'
import { NonFieldErrorComponent } from './components/NonFieldError/NonFieldError'
import { clientErrorHandler } from './handlers/clientErrorHandler'
import { serverErrorHandler } from './handlers/serverErrorHandler'
import type { ClassifiedApiErrors, ErrorClient, FieldErrors, NonFieldErrorItem } from './client.types'

function useError(): ErrorClient {
  const classifiedErrors: ClassifiedApiErrors = {
    on: [],
    expose: {
      fieldErrors: reactive<FieldErrors>({}),
      nonField: ref<NonFieldErrorItem[]>([]),
    },
    reset() {
      this.on = []
      Object.keys(this.expose.fieldErrors).forEach((key) => {
        delete this.expose.fieldErrors[key]
      })
      this.expose.nonField.value = []
    },
  }

  return {
    serverErrorHandler: serverErrorHandler({ classifiedErrors }),
    clientErrorHandler: clientErrorHandler({ classifiedErrors }),
    FieldError: FieldErrorComponent({ fieldErrors: classifiedErrors.expose.fieldErrors }),
    NonFieldError: NonFieldErrorComponent({ nonFieldErrors: classifiedErrors.expose.nonField }),
  }
}

export { useError }

