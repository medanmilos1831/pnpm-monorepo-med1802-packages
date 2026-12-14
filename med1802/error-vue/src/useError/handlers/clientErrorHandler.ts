import type { ClassifiedApiErrors, FieldErrors } from '../client.types'

function clientErrorHandler({ classifiedErrors }: { classifiedErrors: ClassifiedApiErrors }) {
  return (error: FieldErrors) => {
    classifiedErrors.reset()
    Object.assign(classifiedErrors.expose.fieldErrors, error)
  }
}

export { clientErrorHandler }
