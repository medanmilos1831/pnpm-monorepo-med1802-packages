import type {
  DispatchParams,
  MiddlewareParams,
  Observer,
  SubscribeParams,
  Sys,
} from './types'

function toEventKey(topic: string, type: string) {
  return `${topic}:${type}`
}

function createClient(sys: Sys): Observer {
  const { channels } = sys
  let destroyed = false

  function assertActive() {
    if (destroyed) {
      throw new Error('[observer] Observer has been destroyed')
    }
  }

  function findTopic(channelName: string, topicName: string) {
    const channel = channels[channelName]
    if (!channel) {
      return undefined
    }
    return channel.topics[topicName]
  }

  return {
    subscribe(params: SubscribeParams) {
      assertActive()
      const topic = findTopic(params.channel, params.topic)
      if (!topic) {
        sys.fallback({
          channel: params.channel,
          topic: params.topic,
          type: params.type,
          action: 'subscribe',
        })
        return () => {}
      }
      return topic.subscribe({
        key: toEventKey(params.topic, params.type),
        callback: params.callback,
        history: params.history,
      })
    },

    dispatch(params: DispatchParams) {
      assertActive()
      const topic = findTopic(params.channel, params.topic)
      if (!topic) {
        sys.fallback({
          channel: params.channel,
          topic: params.topic,
          type: params.type,
          action: 'dispatch',
        })
        return
      }
      topic.dispatch({
        key: toEventKey(params.topic, params.type),
        payload: params.payload,
        src: params.src,
      })
    },

    destroy() {
      if (destroyed) {
        return
      }
      destroyed = true

      for (const channel of Object.values(channels)) {
        for (const topic of Object.values(channel.topics)) {
          topic.destroy()
        }
      }
      for (const name of Object.keys(channels)) {
        delete channels[name]
      }
    },

    middleware(params: MiddlewareParams) {
      assertActive()
      const topic = findTopic(params.channel, params.topic)
      if (!topic) {
        sys.fallback({
          channel: params.channel,
          topic: params.topic,
          type: params.type,
          action: 'middleware',
        })
        return () => {}
      }
      return topic.middleware({
        key: toEventKey(params.topic, params.type),
        handler: params.handler,
      })
    },
  }
}

export { createClient }
