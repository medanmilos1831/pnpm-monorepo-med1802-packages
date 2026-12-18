# @med1802/error-vue

Headless, typed error handling for Vue 3.

Define once which API errors your app understands. Each form gets a `handler` plus renderless `Errors.Field` / `Errors.NonField` components. No markup, no styles — you own the UI. Missing HTTP `status` is treated as client validation.

## Install

```bash
npm i @med1802/error-vue
# peer: vue@^3
```

## Quick start

```ts
// main.ts
import { createApp } from 'vue'
import { createError } from '@med1802/error-vue'
import App from './App.vue'

const errors = createError(({ when, fallback, message }) => {
  fallback(() => console.warn('Unhandled error'))
  message((e) => e.message ?? e.code)

  when(422, ({ expose }) => {
    expose({ code: 'required_field' })
  })
})

createApp(App).use(errors).mount('#app')
```

```vue
<script setup lang="ts">
import { useError, type ApiError } from '@med1802/error-vue'

const { handler, Errors } = useError()

async function submit() {
  try {
    await api.signUp(form)
  } catch (e) {
    handler(e as ApiError)
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <input v-model="form.email" />
    <Errors.Field name="email" v-slot="{ state, reset }">
      <small v-if="state.message" @click="reset">{{ state.message }}</small>
    </Errors.Field>
  </form>
</template>
```

## How it works

```
ApiError { status?, errors[] }
        │
        ▼
  handler(error)
        │
   ┌────┴────┐
   ▼         ▼
no status   has status
→ UI as-is  → when(status) + code
              expose | on | fallback
```

| API | Role |
|---|---|
| `when(status, …)` | Register codes for an HTTP status |
| `expose({ code })` | Show in UI (`Field` if `context.field`, else `NonField`) |
| `on({ code, handler })` | Side effect (toast, redirect, …) |
| `fallback(fn)` | Unregistered server errors |
| `message(fn)` | Display text for **server** exposed errors (lazy) |
| `handler(error)` | Classify into this form’s UI state |

## Contract

```ts
type ApiErrorItem = {
  type: string
  code: string
  message?: string
  context?: Record<string, unknown> | null // field?, value?
}

type ApiError = {
  status?: number // present → server; missing → client
  errors: ApiErrorItem[]
  message?: string
}
```

## Client validation

Omit `status`. Strategy is skipped; item `message` is shown as-is:

```ts
handler({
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

## Server side effects

```ts
when(401, ({ on }) => {
  on({
    code: 'session_expired',
    handler: () => router.push('/login'),
  })
})

handler(error, { src: 'ProjectDetails', redirect: true })
```

Same code can use both `expose` and `on`.

## Components

**`Errors.Field`** — `name`, optional `keepAlive`

| Slot | |
|---|---|
| `state` | `{ message, code, type, field, value }` |
| `reset` / `resetField` / `resetFields` / `resetAll` | clear helpers |

**`Errors.NonField`** — optional `keepAlive`

| Slot | |
|---|---|
| `state` | `Array<{ message, code, type }>` |
| `hasErrors` | computed boolean |
| `reset` | clear list |

Each `useError()` call has its own state — one per form. Each `handler` call replaces previous errors.

## Exports

```ts
import { createError, useError } from '@med1802/error-vue'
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
