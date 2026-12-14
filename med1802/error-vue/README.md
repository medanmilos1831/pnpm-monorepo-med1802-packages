# @med1802/error-vue

Vue 3 plugin and composables for classifying API errors into field / non-field UI state, with optional side-effect handlers.

## Install

```bash
npm i @med1802/error-vue
```

Peers: `vue` (^3).

## Error contract

Server payloads are expected in this shape:

```ts
type ApiError = {
  status: number
  errors: Array<{
    type: string
    code: string
    message?: string
    context?: Record<string, unknown> | null
  }>
  message?: string
}
```

When an exposed error has `context.field` (string), it becomes a **field** error. Otherwise it is treated as a **non-field** (form-level) error.

## Quick start

```ts
// defineErrors.ts
import type { ErrorDefinition } from '@med1802/error-vue'

export const defineErrors: ErrorDefinition = ({ when, fallback, message }) => {
  fallback(() => {
    // unknown code / status
  })

  message((error) => error.message ?? error.code)

  when(422, ({ expose, on }) => {
    expose({ code: 'required_field' })
    on({
      code: 'session_expired',
      handler: ({ error }) => {
        console.warn(error.code)
      },
    })
  })
}
```

```ts
// main.ts
import { createApp } from 'vue'
import { createError } from '@med1802/error-vue'
import { defineErrors } from './defineErrors'
import App from './App.vue'

createApp(App).use(createError(defineErrors)).mount('#app')
```

```vue
<script setup lang="ts">
import { useError } from '@med1802/error-vue'

const { serverErrorHandler, FieldError, NonFieldError } = useError()

async function submit() {
  try {
    await api.create(payload)
  } catch (error) {
    serverErrorHandler(error as any)
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <FieldError name="email" v-slot="{ state }">
      <span v-if="state.message">{{ state.message }}</span>
    </FieldError>

    <NonFieldError v-slot="{ state, hasErrors }">
      <ul v-if="hasErrors">
        <li v-for="(item, i) in state" :key="i">{{ item.message }}</li>
      </ul>
    </NonFieldError>
  </form>
</template>
```

Install the plugin **before** any component that calls `useError()`.

## API

| Export | Description |
|---|---|
| `createError(definition)` | Vue plugin from a `defineErrors`-style definition |
| `useError()` | Returns handlers + `FieldError` / `NonFieldError` components |

### `defineErrors` helpers

| Helper | Description |
|---|---|
| `when(status, define)` | Register codes for an HTTP status |
| `expose({ code })` | Surface the code as field / non-field UI state |
| `on({ code, handler })` | Run a side-effect for the code |
| `fallback(handler)` | Called when status/code is not registered |
| `message(handler)` | Maps an error item to a display string (e.g. i18n) |

### `useError()` client

| Member | Description |
|---|---|
| `serverErrorHandler(error, context?)` | Classify an `ApiError` into state / `on` handlers |
| `clientErrorHandler(fieldErrors)` | Set client-side field errors directly |
| `FieldError` | Renderless field error component (`name`, optional `keepAlive`) |
| `NonFieldError` | Renderless non-field error list component |

## Notes

- Missing plugin → throws: call `app.use(createError(...))` first.
- Keep app-specific codes and i18n in your own `defineErrors` module.
## License

MIT
