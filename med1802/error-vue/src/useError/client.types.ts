import type { ComputedRef, Ref, VNode } from 'vue'
import type { ApiError, ServerErrorContext } from '../plugin.types'

type ErrorState = {
  get message(): string | undefined
  code: string | undefined
  type: string | undefined
  field: string | undefined
  value: unknown | undefined
}

type FieldErrors = Record<string, Partial<ErrorState>>

type NonFieldErrorItem = {
  get message(): string
  code: string
  type: string
}

type ClassifiedApiErrors = {
  on: (() => void)[]
  expose: {
    fieldErrors: FieldErrors
    nonField: Ref<NonFieldErrorItem[]>
  }
  reset: () => void
}

type FieldErrorProps = {
  name: string
  keepAlive?: boolean
}

/**
 * Slot props exposed by {@link FieldError} default slot.
 */
type FieldErrorSlotProps = {
  /** Current error state for the bound field. */
  get state(): ErrorState
  /** Clears the error for the bound field. */
  reset: () => void
  /** Clears the error for a single field by name. */
  resetField: (fieldName: string) => void
  /** Clears errors for the given field names. */
  resetFields: (fieldNames: string[]) => void
  /** Clears all field errors. */
  resetAll: () => void
}

/**
 * Slot props exposed by {@link NonFieldError} default slot.
 */
type NonFieldErrorSlotProps = {
  /** Current list of non-field (form-level) errors. */
  get state(): NonFieldErrorItem[]
  /** Whether any non-field errors are present. */
  hasErrors: ComputedRef<boolean>
  /** Clears all non-field errors. */
  reset: () => void
}

/**
 * Public API returned by {@link useError}. Provides handlers for server and client
 * validation errors, plus slot-based components for rendering field and non-field errors.
 */
type ErrorClient = {
  serverErrorHandler: (error: ApiError, context?: ServerErrorContext) => void
  clientErrorHandler: (error: FieldErrors) => void
  FieldError: new () => {
    $slots: {
      default: (props: FieldErrorSlotProps) => VNode[]
    }
  }
  NonFieldError: new () => {
    $slots: {
      default: (props: NonFieldErrorSlotProps) => VNode[]
    }
  }
}

export type {
  ClassifiedApiErrors,
  ErrorClient,
  ErrorState,
  FieldErrorProps,
  FieldErrors,
  FieldErrorSlotProps,
  NonFieldErrorItem,
  NonFieldErrorSlotProps,
}
