import { computed, onBeforeMount, onUnmounted, ref, watch, type Ref } from 'vue'
import type { NonFieldErrorItem } from '../../client.types'

function useNonFieldError({
  keepAlive,
  nonFieldErrors,
}: {
  keepAlive: boolean
  nonFieldErrors: Ref<NonFieldErrorItem[]>
}) {
  const state = ref<NonFieldErrorItem[]>([])

  onBeforeMount(() => {
    if (keepAlive) {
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
    if (!keepAlive) {
      nonFieldErrors.value = []
    }
  })

  function reset() {
    state.value = []
  }

  const hasErrors = computed(() => state.value.length > 0)

  return {
    get state() {
      return state.value
    },
    hasErrors,
    reset,
  }
}

export { useNonFieldError }
