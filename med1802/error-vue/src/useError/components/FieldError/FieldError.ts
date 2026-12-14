import { defineComponent, type SlotsType, type VNode } from 'vue'
import type { FieldErrorSlotProps, FieldErrors } from '../../client.types'
import { useFieldError } from './useFieldError'

export const FieldErrorComponent = ({ fieldErrors }: { fieldErrors: FieldErrors }) =>
  defineComponent({
    setup(props, { slots }) {
      const client = useFieldError({
        ...props,
        fieldErrors,
      })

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
