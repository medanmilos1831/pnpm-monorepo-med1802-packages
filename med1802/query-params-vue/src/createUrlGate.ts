/** Tracks whether state is currently being applied from the URL (hydrate, popstate). */
function createUrlGate() {
  let applyingFromUrl = false

  /** Runs `fn` with effects and URL sync suppressed. Sync watchers only. */
  function applyFromUrl(fn: () => void) {
    const prev = applyingFromUrl
    applyingFromUrl = true
    try {
      fn()
    } finally {
      applyingFromUrl = prev
    }
  }

  return {
    get applyingFromUrl() {
      return applyingFromUrl
    },
    applyFromUrl,
  }
}

export { createUrlGate }
