# @med1802/error-vue

Headless, typed error handling for Vue 3 applications.

`@med1802/error-vue` turns error payloads — from your API or from client-side validation — into predictable UI state. You describe **once** which errors your application understands, and every form gets a single `handler` plus two renderless components for displaying field-level and form-level errors.

The package renders no markup and ships no styles. You own the template; it gives you the state.

- **Declarative strategy** — map HTTP statuses and error codes to behavior in one place.
- **One entry point** — the same `handler` accepts server and client errors.
- **Renderless components** — `Errors.Field` and `Errors.NonField` expose state through scoped slots.
- **Fully typed** — slot props, payloads, and the strategy definition are typed end to end.

## Table of contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Core concepts](#core-concepts)
- [The error contract](#the-error-contract)
- [Step 1 — Define the strategy](#step-1--define-the-strategy)
- [Step 2 — Install the plugin](#step-2--install-the-plugin)
- [Step 3 — Handle errors in a component](#step-3--handle-errors-in-a-component)
- [Step 4 — Render field errors](#step-4--render-field-errors)
- [Step 5 — Render form-level errors](#step-5--render-form-level-errors)
- [Client-side validation](#client-side-validation)
- [Side effects with `on`](#side-effects-with-on)
- [Messages and i18n](#messages-and-i18n)
- [Integrating an HTTP client](#integrating-an-http-client)
- [How classification works](#how-classification-works)
- [API reference](#api-reference)
- [License](#license)

## Installation

```bash
npm install @med1802/error-vue
```

```bash
pnpm add @med1802/error-vue
```

**Peer dependency:** `vue@^3`.

## Quick start

```ts
// main.ts
import { createApp } from 'vue'
import { createError } from '@med1802/error-vue'
import App from './App.vue'

const errors = createError(({ when, fallback }) => {
  fallback(() => console.warn('Unhandled error'))

  when(422, ({ expose }) => {
    expose({ code: 'required_field' })
  })
})

createApp(App).use(errors).mount('#app')
```

```vue
<!-- SignUpForm.vue -->
<script setup lang="ts">
import { useError, type ApiError } from '@med1802/error-vue'

const { handler, Errors } = useError()

async function submit() {
  try {
    await api.signUp(form)
  } catch (error) {
    handler(error as ApiError)
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <input v-model="form.email" />
    <Errors.Field name="email" v-slot="{ state }">
      <small v-if="state.message">{{ state.message }}</small>
    </Errors.Field>

    <button type="submit">Sign up</button>
  </form>
</template>
```

That is the whole loop: **define → install → handle → render**. The sections below walk through each part in detail.

## Core concepts

```
             ApiError { source?, status?, errors[] }
                              │
                              ▼
                 useError().handler(error)
                              │
            ┌─────────────────┴─────────────────┐
            ▼                                   ▼
    source: CLIENT                      server (default)
  written directly to UI         looked up by status + code
                                                │
                        ┌───────────────────────┼───────────────────────┐
                        ▼                       ▼                       ▼
                     expose                     on                  not found
              Errors.Field / NonField      side-effect handler      fallback()
```

| Concept | Purpose |
|---|---|
| `when(status)` | Groups the error codes that can occur for a given HTTP status. |
| `expose({ code })` | Makes an error visible in the UI. |
| `on({ code, handler })` | Runs a side effect for an error (toast, redirect, logging, …). |
| `fallback(handler)` | Called for anything the strategy does not recognize. |
| `message(handler)` | Turns an error item into the text shown to the user. |
| `handler(error)` | Classifies a payload into UI state for one form. |

An exposed error is a **field error** when its `context.field` is a string, and a **non-field (form-level) error** otherwise.

## The error contract

Every error that reaches `handler` must have this shape:

```ts
type ApiErrorItem = {
  type: string
  code: string
  message?: string
  context?: Record<string, unknown> | null
}

type ApiError = {
  source?: ErrorSource // 'server' (default) | 'client'
  status?: number      // required for server errors
  errors: ApiErrorItem[]
  message?: string
}
```

Two `context` keys have special meaning:

| Key | Meaning |
|---|---|
| `context.field` | Name of the field the error belongs to. If it is a string, the error is a field error. |
| `context.value` | The offending value. Available as `state.value` in `Errors.Field`. |

A typical server response:

```json
{
  "status": 422,
  "errors": [
    {
      "type": "validation",
      "code": "required_field",
      "context": { "field": "email", "value": "" }
    },
    {
      "type": "business",
      "code": "duplicate_name"
    }
  ]
}
```

With `required_field` and `duplicate_name` both exposed for `422`, the first item becomes a field error on `email`, and the second becomes a form-level error because it has no `context.field`.

## Step 1 — Define the strategy

The strategy is a plain function of type `ErrorDefinition`. Keep it in your application, next to your API layer, so error codes and translations never leak into the package.

```ts
// errors/defineErrors.ts
import type { ErrorDefinition } from '@med1802/error-vue'

export const defineErrors: ErrorDefinition = ({ when, fallback, message }) => {
  fallback(() => {
    // Anything not registered below ends up here.
  })

  message((error) => error.message ?? error.code)

  when(404, ({ expose }) => {
    expose({ code: 'entity_not_found' })
  })

  when(409, ({ expose }) => {
    expose({ code: 'duplicate_name' })
    expose({ code: 'related_records_exist' })
  })

  when(422, ({ expose }) => {
    expose({ code: 'required_field' })
    expose({ code: 'invalid_value' })
    expose({ code: 'invalid_choice' })
  })
}
```

A few rules worth knowing:

- Calling `when` for the same status more than once **merges** the registrations.
- Exposing the same code twice has no extra effect.
- A code is only known **for the status it was registered under**. `required_field` under `422` is unknown if it arrives with `400`.

## Step 2 — Install the plugin

`createError` wraps your strategy in a Vue plugin:

```ts
// main.ts
import { createApp } from 'vue'
import { createError } from '@med1802/error-vue'
import { defineErrors } from './errors/defineErrors'
import App from './App.vue'

createApp(App)
  .use(createError(defineErrors))
  .mount('#app')
```

The strategy is provided at the application level, so install the plugin before mounting any component that calls `useError()`.

## Step 3 — Handle errors in a component

`useError()` returns a `handler` and the `Errors` components that belong to it:

```vue
<script setup lang="ts">
import { useError, type ApiError } from '@med1802/error-vue'

const { handler, Errors } = useError()

async function save() {
  try {
    await api.projects.create(form)
  } catch (error) {
    handler(error as ApiError)
  }
}
</script>
```

Each call to `handler` **replaces** the previous state: all field and form-level errors are cleared before the new payload is classified. You never have to reset manually between submissions.

> **Scope:** every `useError()` call creates an independent error state. Call it once per form — typically in the form's root component — and pass `Errors` down if child components need to render errors.

## Step 4 — Render field errors

`Errors.Field` binds to a single field by `name` and exposes its state through the default slot.

```vue
<template>
  <label>
    Email
    <input v-model="form.email" />
  </label>

  <Errors.Field name="email" v-slot="{ state }">
    <p v-if="state.message" class="error">{{ state.message }}</p>
  </Errors.Field>
</template>
```

`state` always has the same shape. When there is no error, every key is `undefined`, so `v-if="state.message"` is all you need:

```ts
state = {
  message: string | undefined
  code: string | undefined
  type: string | undefined
  field: string | undefined
  value: unknown
}
```

### Clearing errors

A common pattern is to clear a field's error as soon as the user edits it:

```vue
<Errors.Field name="email" v-slot="{ state, reset }">
  <input v-model="form.email" @input="reset" />
  <p v-if="state.message">{{ state.message }}</p>
</Errors.Field>
```

The slot also gives you helpers that reach other fields of the same form:

```vue
<Errors.Field name="password" v-slot="{ state, resetFields, resetAll }">
  <input v-model="form.password" @input="resetFields(['password', 'passwordConfirm'])" />
  <p v-if="state.message">{{ state.message }}</p>
  <button type="button" @click="resetAll">Clear all field errors</button>
</Errors.Field>
```

### Fields rendered after the error arrives

By default a field only reacts to errors that arrive **while it is mounted**. If the field is rendered later — inside a tab, a step of a wizard, or behind a `v-if` — set `keepAlive` so it picks up an error that already exists:

```vue
<Errors.Field name="address" keep-alive v-slot="{ state }">
  <p v-if="state.message">{{ state.message }}</p>
</Errors.Field>
```

## Step 5 — Render form-level errors

Errors without a `context.field` — business rules, conflicts, "not found" — go to `Errors.NonField`. Its `state` is an array:

```vue
<template>
  <Errors.NonField v-slot="{ state, hasErrors, reset }">
    <div v-if="hasErrors" role="alert" class="form-alert">
      <p v-for="item in state" :key="item.code">{{ item.message }}</p>
      <button type="button" @click="reset">Dismiss</button>
    </div>
  </Errors.NonField>
</template>
```

| Slot prop | Description |
|---|---|
| `state` | `Array<{ message, code, type }>` |
| `hasErrors` | Computed `boolean`; `true` when `state` is not empty. |
| `reset()` | Clears the errors displayed by this component. |

Form-level errors are considered transient. When `Errors.NonField` unmounts, it clears the form-level error list. Pass `keep-alive` to keep the list across unmounts and to show errors that arrived before the component was mounted.

## Client-side validation

Client errors use the **same** `handler` and the **same** components. Mark the payload with `source: ErrorSource.CLIENT` and it skips the strategy entirely:

```ts
import { ErrorSource, type ApiError } from '@med1802/error-vue'

handler({
  source: ErrorSource.CLIENT,
  errors: [
    {
      type: 'validation',
      code: 'required',
      message: 'Email is required',
      context: { field: 'email' },
    },
  ],
})
```

For client errors:

- No `status` is required, and `when` / `on` / `fallback` are not consulted.
- `message` is shown **as is** — the global `message()` handler is not applied, because client validation messages are usually already localized.
- Items with `context.field` become field errors; the rest become form-level errors.

This makes it straightforward to adapt any validation library. A small adapter for a schema validator might look like this:

```ts
// errors/fromValidation.ts
import { ErrorSource, type ApiError } from '@med1802/error-vue'

type Issue = { path: string; message: string; rule: string }

export function fromValidation(issues: Issue[]): ApiError {
  return {
    source: ErrorSource.CLIENT,
    errors: issues.map((issue) => ({
      type: 'validation',
      code: issue.rule,
      message: issue.message,
      context: { field: issue.path },
    })),
  }
}
```

```ts
async function submit() {
  const issues = validate(form)
  if (issues.length) {
    handler(fromValidation(issues))
    return
  }

  try {
    await api.signUp(form)
  } catch (error) {
    handler(error as ApiError)
  }
}
```

## Side effects with `on`

Some errors need an action rather than a message: redirect to login, show a toast, refresh a token. Register them with `on`:

```ts
when(401, ({ on }) => {
  on({
    code: 'session_expired',
    handler: () => router.push('/login'),
  })
})
```

The handler receives the error item and the optional context passed to `handler`:

```ts
when(404, ({ on }) => {
  on({
    code: 'entity_not_found',
    handler: ({ error, context }) => {
      if (context?.redirect) router.push('/not-found')
      logger.warn(error.code, context?.src)
    },
  })
})
```

```ts
handler(error as ApiError, { src: 'ProjectDetails', redirect: true })
```

### Combining `on` and `expose`

The same code can be both shown and acted on:

```ts
when(409, ({ expose, on }) => {
  expose({ code: 'duplicate_name' })
  on({
    code: 'duplicate_name',
    handler: () => analytics.track('duplicate_name'),
  })
})
```

Multiple `on` handlers for the same code are allowed. They run in the order in which they were registered.

## Messages and i18n

`message` decides the text shown for every **server** error that is exposed. It is evaluated lazily, when the UI reads `state.message`, so a reactive translation function stays in sync with locale changes.

```ts
import { i18n } from './i18n'

message((error) => {
  const key = `errors.${error.code}`
  return i18n.global.te(key)
    ? i18n.global.t(key, error.context ?? {})
    : error.message ?? i18n.global.t('errors.unknown')
})
```

If you do not register `message`, the server's `error.message` is used, falling back to `'Unknown error'`.

## Integrating an HTTP client

The package does not depend on any HTTP library. Normalize errors once, at the edge of your API layer, and every form can pass them straight to `handler`.

```ts
// api/client.ts
import axios from 'axios'
import type { ApiError } from '@med1802/error-vue'

export const http = axios.create({ baseURL: '/api' })

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError: ApiError = {
      status: error.response?.status,
      errors: error.response?.data?.errors ?? [],
      message: error.response?.data?.message,
    }
    return Promise.reject(apiError)
  },
)
```

If `status` is missing — for example on a network failure — `handler` calls `fallback()`.

## How classification works

When `handler(error, context?)` runs:

1. The current field and form-level errors of this `useError()` instance are cleared.
2. If `error.source` is `ErrorSource.CLIENT`, every item is written to the UI using its own `message`. Processing stops here.
3. If `error.status` is missing, `fallback()` is called once. Processing stops here.
4. For every item in `error.errors`, the strategy is looked up by `status` and `code`:
   - **Not registered** (neither `on` nor `expose`) → `fallback()` is called for that item.
   - **`on`** → every registered handler is called with `{ error: item, context }`.
   - **`expose`** with a string `context.field` → a field error is written under that name.
   - **`expose`** without a field → a form-level error is added.

## API reference

### `createError(definition)`

Creates the Vue plugin. `definition` is called once, at install time, with:

| Method | Signature | Description |
|---|---|---|
| `when` | `(status: number, define: (api) => void) => void` | Registers codes for an HTTP status. |
| `fallback` | `(handler: () => void) => void` | Called for unregistered statuses or codes. |
| `message` | `(handler: (error: ApiErrorItem) => string) => void` | Resolves display text for server errors. |

Inside `when`, `define` receives:

| Method | Signature | Description |
|---|---|---|
| `expose` | `({ code: string }) => void` | Shows the error in the UI. |
| `on` | `({ code: string, handler }) => void` | Runs `handler({ error, context })` when the error occurs. |

### `useError()`

Returns an `ErrorClient`:

| Member | Type | Description |
|---|---|---|
| `handler` | `(error: ApiError, context?: { src?: string; redirect?: boolean }) => void` | Classifies an error payload. |
| `Errors.Field` | Component | Renderless field error. |
| `Errors.NonField` | Component | Renderless form-level error list. |

### `Errors.Field`

| Prop | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | — | Field to bind to. Required. |
| `keepAlive` | `boolean` | `false` | Pick up an error that existed before mount. |

| Slot prop | Description |
|---|---|
| `state` | `{ message, code, type, field, value }` |
| `reset()` | Clears this field. |
| `resetField(name)` | Clears one field by name. |
| `resetFields(names)` | Clears several fields. |
| `resetAll()` | Clears every field error. |

### `Errors.NonField`

| Prop | Type | Default | Description |
|---|---|---|---|
| `keepAlive` | `boolean` | `false` | Show errors that existed before mount and keep them after unmount. |

| Slot prop | Description |
|---|---|
| `state` | `Array<{ message, code, type }>` |
| `hasErrors` | `ComputedRef<boolean>` |
| `reset()` | Clears the displayed errors. |

### Exports

```ts
// Runtime
import { createError, useError, ErrorSource } from '@med1802/error-vue'

// Types
import type {
  ApiError,
  ApiErrorItem,
  ErrorDefinition,
  ErrorClient,
  ErrorState,
  FieldErrors,
  FieldErrorProps,
  FieldErrorSlotProps,
} from '@med1802/error-vue'
```

## License

MIT
