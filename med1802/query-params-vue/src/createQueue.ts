function createQueue() {
  let pending: Promise<unknown> = Promise.resolve()

  function enqueue(task: () => void | Promise<unknown>) {
    pending = pending.then(() => task()).catch(() => undefined)
    return pending
  }

  return {
    enqueue,
  }
}

const sharedQueue = createQueue()

export { createQueue, sharedQueue }
