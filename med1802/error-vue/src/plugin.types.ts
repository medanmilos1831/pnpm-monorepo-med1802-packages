import type { InjectionKey } from 'vue'

enum ErrorSource {
  SERVER = 'server',
  CLIENT = 'client',
}

type ApiErrorItem = {
  type: string
  code: string
  message?: string
  context?: Record<string, unknown> | null
}

type ApiError = {
  source?: ErrorSource
  status?: number
  errors: ApiErrorItem[]
  message?: string
}

type ServerErrorContext = {
  src?: string
  redirect?: boolean
}

type OnErrorHandler = (params: {
  error: ApiErrorItem
  context?: ServerErrorContext
}) => void
type FallbackErrorHandler = () => void
type ErrorMessageHandler = (error: ApiErrorItem) => string

type ExposeErrorDefinition = {
  code: string
}

type OnErrorDefinition = {
  code: string
  handler: OnErrorHandler
}

type WhenApi = {
  expose: (params: ExposeErrorDefinition) => void
  on: (params: OnErrorDefinition) => void
}

type ErrorConfig = {
  when: (status: number, define: (api: WhenApi) => void) => void
  fallback: (handler: FallbackErrorHandler) => void
  message: (handler: ErrorMessageHandler) => void
}

type ErrorDefinition = (config: ErrorConfig) => void

type StatusErrorDefinition = {
  on: Record<string, Array<{ handler: OnErrorHandler }>>
  expose: string[]
}

type ErrorStrategyContext = {
  definitions: Record<number, StatusErrorDefinition>
  fallbackHandler: FallbackErrorHandler
  message: ErrorMessageHandler
}

export const ERROR_STRATEGY_PROVIDER_KEY: InjectionKey<ErrorStrategyContext> = Symbol(
  'ERROR_STRATEGY_PROVIDER_KEY',
)

export { ErrorSource }
export type {
  ApiError,
  ApiErrorItem,
  ErrorConfig,
  ErrorDefinition,
  ExposeErrorDefinition,
  OnErrorDefinition,
  WhenApi,
  ErrorStrategyContext,
  ServerErrorContext,
  StatusErrorDefinition,
}
