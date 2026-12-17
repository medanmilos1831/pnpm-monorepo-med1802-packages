import { defineComponent, onBeforeMount, ref, watch, type SlotsType, type VNode } from 'vue'
import type { ErrorState, FieldErrorSlotProps, FieldErrors } from '../client.types'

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

export const FieldErrorComponent = ({ fieldErrors }: { fieldErrors: FieldErrors }) =>
  defineComponent({
    setup(props, { slots }) {
      const state = ref<ErrorState>(createInitState())

      onBeforeMount(() => {
        if (props.keepAlive && fieldErrors[props.name]) {
          state.value = fieldErrors[props.name] as ErrorState
        }
      })

      watch(
        () => fieldErrors[props.name],
        (value) => {
          state.value = value ? (value as ErrorState) : createInitState()
        },
      )

      function reset() {
        delete fieldErrors[props.name]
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

      const client = {
        get state() {
          return state.value
        },
        resetField,
        resetFields,
        resetAll,
        reset,
      }

      return () => {
        return slots.default?.(client)
      }
    },
    props: {
      name: {
        type: String,
        required: true,
      },
      keepAlive: {
        type: Boolean,
        default: false,
      },
    },
    slots: Object as SlotsType<{
      default: (props: FieldErrorSlotProps) => VNode[]
    }>,
  })
