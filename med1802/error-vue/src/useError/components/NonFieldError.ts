import {
  computed,
  defineComponent,
  onBeforeMount,
  onUnmounted,
  ref,
  watch,
  type Ref,
  type SlotsType,
  type VNode,
} from 'vue'
import type { NonFieldErrorItem, NonFieldErrorSlotProps } from '../client.types'

export const NonFieldErrorComponent = ({
  nonFieldErrors,
}: {
  nonFieldErrors: Ref<NonFieldErrorItem[]>
}) =>
  defineComponent({
    setup(props, { slots }) {
      const state = ref<NonFieldErrorItem[]>([])

      onBeforeMount(() => {
        if (props.keepAlive) {
          state.value = [...nonFieldErrors.value]
        }
      })

      watch(
        nonFieldErrors,
        (value) => {
          state.value = [...value]
        },
        { deep: true },
      )

      onUnmounted(() => {
        if (!props.keepAlive) {
          nonFieldErrors.value = []
        }
      })

      function reset() {
        state.value = []
      }

      const hasErrors = computed(() => state.value.length > 0)

      const client = {
        get state() {
          return state.value
        },
        hasErrors,
        reset,
      }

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
