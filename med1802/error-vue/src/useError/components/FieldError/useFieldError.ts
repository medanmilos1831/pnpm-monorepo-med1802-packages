import { onBeforeMount, ref, watch } from 'vue'
import type { ErrorState, FieldErrors } from '../../client.types'

function createInitState(): ErrorState {
  return {
    code: undefined,
    type: undefined,
    field: undefined,
    value: undefined,
    get message() {
      return undefined
    },
  }
}

function useFieldError({
  name,
  keepAlive,
  fieldErrors,
}: {
  name: string
  keepAlive: boolean
  fieldErrors: FieldErrors
}) {
  const state = ref<ErrorState>(createInitState())

  onBeforeMount(() => {
    if (keepAlive && fieldErrors[name]) {
      state.value = fieldErrors[name] as ErrorState
    }
  })

  watch(
    () => fieldErrors[name],
    (value) => {
      state.value = value ? (value as ErrorState) : createInitState()
    },
  )

  function reset() {
    delete fieldErrors[name]
    state.value = createInitState()
  }

  function resetField(fieldName: string) {
    delete fieldErrors[fieldName]
    state.value = createInitState()
  }

  function resetAll() {
    Object.keys(fieldErrors).forEach((fieldName) => {
      delete fieldErrors[fieldName]
    })
    state.value = createInitState()
  }

  function resetFields(fieldNames: string[]) {
    fieldNames.forEach((fieldName) => {
      delete fieldErrors[fieldName]
    })
    state.value = createInitState()
  }

  return {
    get state() {
      return state.value
    },
    resetField,
    resetFields,
    resetAll,
    reset,
  }
}

export { useFieldError }
