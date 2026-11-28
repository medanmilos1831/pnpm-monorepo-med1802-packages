export type BeforeDispatchParams = {
  key: string
  payload: unknown
  src?: unknown
  preventDefault: () => void
}

export type BeforeDispatchHandler = (params: BeforeDispatchParams) => void

export type TopicConfig = {
  historyStack?: number
  beforeDispatch?: BeforeDispatchHandler
}

export type ChannelApi = {
  topic: (name: string, config?: TopicConfig) => void
}

export type FallbackHandler = (params: {
  channel: string
  topic: string
  type: string
  action: 'dispatch' | 'subscribe' | 'middleware'
}) => void

export type ObserverApi = {
  channel: (name: string, define: (api: ChannelApi) => void) => void
  fallback: (handler: FallbackHandler) => void
}

export type TopicDispatchParams = {
  key: string
  payload: unknown
  src?: unknown
}

export type SubscribeEvent = {
  payload: unknown
  src?: unknown
  /** Live dispatch only — middleware scratchpad. Absent on history replay. */
  slot?: unknown
}

export type MiddlewareStateUpdater = (prev: unknown) => unknown

export type MiddlewareSetState = (
  callback: MiddlewareStateUpdater,
) => void

export type MiddlewarePrevItem = {
  isSkipped: boolean
}

export type MiddlewareEvent = {
  setState: MiddlewareSetState
  skip: () => void
  break: () => void
  prev?: MiddlewarePrevItem
}

export type MiddlewareHandler = (event: MiddlewareEvent) => void

export type TopicSubscribeParams = {
  key: string
  callback: (event: SubscribeEvent) => void
  history?: number
}

export type TopicMiddlewareParams = {
  key: string
  handler: MiddlewareHandler
}

export type MiddlewareParams = {
  channel: string
  topic: string
  type: string
  handler: MiddlewareHandler
}

export type StoredEvent = {
  key: string
  payload: unknown
  src?: unknown
  at: number
}

/** History buffers keyed by `topic:type` event key. */
export type EventsByKey = Record<string, StoredEvent[]>


export type Unsubscribe = () => void

export type Topic = {
  dispatch: (params: TopicDispatchParams) => void
  subscribe: (params: TopicSubscribeParams) => Unsubscribe
  destroy: () => void
  middleware: (params: TopicMiddlewareParams) => Unsubscribe
}

export type Channel = {
  target: EventTarget
  topics: Record<string, Topic>
}

export type DispatchParams = {
  channel: string
  topic: string
  type: string
  payload: unknown
  src?: unknown
}

export type SubscribeParams = {
  channel: string
  topic: string
  type: string
  callback: (event: SubscribeEvent) => void
  history?: number
}

export type Observer = {
  subscribe: (params: SubscribeParams) => Unsubscribe
  dispatch: (params: DispatchParams) => void
  destroy: () => void
  middleware: (params: MiddlewareParams) => Unsubscribe
}

export type CreateTopicOptions = {
  target: EventTarget
  config?: TopicConfig
}

export type Sys = {
  api: ObserverApi
  channels: Record<string, Channel>
  readonly fallback: FallbackHandler
}
