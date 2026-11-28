import { createTopic } from './createTopic'
import type {
  Channel,
  FallbackHandler,
  Sys,
  TopicConfig,
} from './types'

function createSys(): Sys {
  const channels: Record<string, Channel> = {}
  let fallbackHandler: FallbackHandler = () => {}

  return {
    channels,
    get fallback() {
      return fallbackHandler
    },
    api: {
      channel(name, define) {
        if (channels[name]) {
          console.error(`[observer] Channel "${name}" already defined`)
          return
        }

        const channel: Channel = {
          target: new EventTarget(),
          topics: {},
        }

        define({
          topic(topicName, config?: TopicConfig) {
            if (channel.topics[topicName]) {
              console.error(
                `[observer] Topic "${topicName}" already defined on channel "${name}"`,
              )
              return
            }

            channel.topics[topicName] = createTopic({
              target: channel.target,
              config,
            })
          },
        })

        channels[name] = channel
      },



      fallback(handler) {
        fallbackHandler = handler
      },
    },
  }
}

export { createSys }
