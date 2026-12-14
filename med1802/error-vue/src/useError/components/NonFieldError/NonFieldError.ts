import { defineComponent, type Ref, type SlotsType, type VNode } from 'vue'
import type { NonFieldErrorItem, NonFieldErrorSlotProps } from '../../client.types'
import { useNonFieldError } from './useNonFieldError'

export const NonFieldErrorComponent = ({
  nonFieldErrors,
}: {
  nonFieldErrors: Ref<NonFieldErrorItem[]>
}) =>
  defineComponent({
    setup(props, { slots }) {
      const client = useNonFieldError({
        ...props,
        nonFieldErrors,
      })

      return () => {
        return slots.default?.(client)
      }
    },
    props: {
      keepAlive: {
        type: Boolean,
        default: false,
      },
    },
    slots: Object as SlotsType<{
      default: (props: NonFieldErrorSlotProps) => VNode[]
    }>,
  })
