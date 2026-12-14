# @med1802/error-vue

Headless Vue 3 error handling for API responses.

Declare which HTTP status + error codes your app understands once (`createError`), then in forms call `useError()` to classify a payload into **field** / **non-field** UI state — or run side-effect handlers. You own the markup; the package only exposes slot props.

## Install

```bash
npm i @med1802/error-vue
```

Peers: `vue` (^3).

## Mental model

```
ApiError { status, errors[] }
        │
        ▼
 createError(defineErrors)     ← app.use(...) once
        │
        ▼
 useError().serverErrorHandler(error)
        │
        ├─ known code + expose ──► FieldError / NonFieldError state
        ├─ known code + on     ──► side-effect handler
        └─ unknown             ──► fallback()
```

| Concept | Role |
|---|---|
| **`when(status)`** | Bucket for codes that belong to an HTTP status (`422`, `404`, …). |
| **`expose`** | Surface the code in UI state (field or non-field). |
| **`on`** | Run a side-effect for the code (toast, redirect, log, …). |
| **`fallback`** | Called when status/code is not registered. |
| **`message`** | Maps an error item to the string shown in the UI (often i18n). |

Classification rules for an **exposed** item:

1. If `context.field` is a **string** → **field** error (keyed by that name).
2. Otherwise → **non-field** (form-level) error.

Same status/code can be both `expose`d and `on` (UI + side-effect).

## Error contract

Server payloads must match:

```ts
type ApiErrorItem = {
  type: string
  code: string
  message?: string
  context?: Record<string, unknown> | null
  // field errors use: context.field (string), optional context.value
}

type ApiError = {
  status: number
  errors: ApiErrorItem[]
  message?: string
}
```

Example:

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

Here `required_field` becomes a field error on `email`; `duplicate_name` becomes a non-field error (no `context.field`).

## Define the strategy

Keep codes and i18n in the app — not in the package.

```ts
// defineErrors.ts
import type { ErrorDefinition } from '@med1802/error-vue'

export const defineErrors: ErrorDefinition = ({ when, fallback, message }) => {
  fallback(() => {
    // unknown status/code — toast, report, ignore, …
  })

  message((error) => {
    // plug in vue-i18n, a dictionary, or the server message
    return error.message ?? error.code
  })

  when(404, ({ expose }) => {
    expose({ code: 'entity_not_found' })
  })

  when(409, ({ expose }) => {
    expose({ code: 'duplicate_name' })
    expose({ code: 'related_records_exist' })
  })

  when(422, ({ expose, on }) => {
    expose({ code: 'required_field' })
    expose({ code: 'invalid_value' })
    expose({ code: 'invalid_choice' })

    on({
      code: 'session_expired',
      handler: ({ error, context }) => {
        // side-effect only — not shown via FieldError unless also expose()'d
        console.warn(error.code, context)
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

Install the plugin **before** any component that calls `useError()`.

## Use in a form

```vue
<script setup lang="ts">
import { useError } from '@med1802/error-vue'
import type { ApiError } from '@med1802/error-vue'

const { serverErrorHandler, clientErrorHandler, FieldError, NonFieldError } =
  useError()

async function submit() {
  try {
    await api.create(payload)
  } catch (error) {
    serverErrorHandler(error as ApiError)
  }
}

function onEmailBlur(value: string) {
  if (!value.trim()) {
    clientErrorHandler({
      email: { code: 'required_field', field: 'email', message: 'Required' },
    })
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <label>
      Email
      <input @blur="onEmailBlur(($event.target as HTMLInputElement).value)" />
      <FieldError name="email" v-slot="{ state, reset }">
        <span v-if="state.message" @click="reset">{{ state.message }}</span>
      </FieldError>
    </label>

    <NonFieldError v-slot="{ state, hasErrors, reset }">
      <div v-if="hasErrors">
        <p v-for="(item, i) in state" :key="i">{{ item.message }}</p>
        <button type="button" @click="reset">Dismiss</button>
      </div>
    </NonFieldError>

    <button type="submit">Save</button>
  </form>
</template>
```

Each `useError()` call creates its **own** field / non-field state. Share one client across a form tree (pass components down, or call it once in the form root).

## Classification flow

When `serverErrorHandler(error)` runs:

1. Reset current field + non-field state for that client.
2. For each item in `error.errors`:
   - Look up `on` / `expose` for `error.status` + `item.code`.
   - Neither → `fallback()`.
   - `on` → queue the handler for later (after the loop).
   - `expose` + string `context.field` → write field state (message via `message()`).
   - `expose` without field → push non-field state.
3. Run queued `on` handlers.

`clientErrorHandler(fieldErrors)` skips the strategy table and writes field state directly (useful for local/client validation).

## Components

### `FieldError`

| Prop | Default | Description |
|---|---|---|
| `name` | — | Field key to bind (required) |
| `keepAlive` | `false` | On mount, keep an existing error for `name` if present |

Default slot props:

| Prop | Description |
|---|---|
| `state` | `{ message, code, type, field, value }` |
| `reset()` | Clear this field |
| `resetField(name)` | Clear a field by name |
| `resetFields(names)` | Clear several fields |
| `resetAll()` | Clear all field errors |

### `NonFieldError`

| Prop | Default | Description |
|---|---|---|
| `keepAlive` | `false` | On mount, seed from current non-field list; if `false`, clears non-field state on unmount |

Default slot props:

| Prop | Description |
|---|---|
| `state` | Array of `{ message, code, type }` |
| `hasErrors` | Computed `boolean` |
| `reset()` | Clear all non-field errors |

## API reference

### `createError(definition)`

Returns a Vue plugin. `definition` receives:

| Helper | Description |
|---|---|
| `when(status, define)` | Register codes for an HTTP status |
| `fallback(handler)` | Unknown status/code |
| `message(handler)` | `(error) => string` for display text |

Inside `when`, `define` receives:

| Helper | Description |
|---|---|
| `expose({ code })` | Mark code as UI-visible |
| `on({ code, handler })` | Side-effect; `handler({ error, context? })` |

Optional `context` on `serverErrorHandler` / `on` handlers:

```ts
type ServerErrorContext = {
  src?: string
  redirect?: boolean
}
```

### `useError()`

| Member | Description |
|---|---|
| `serverErrorHandler(error, context?)` | Classify an `ApiError` |
| `clientErrorHandler(fieldErrors)` | Set field errors locally |
| `FieldError` | Renderless field error component |
| `NonFieldError` | Renderless non-field error component |

## Notes

- Missing plugin → throws: call `app.use(createError(...))` first.
- Codes, status maps, and i18n stay in your app (`defineErrors`).
- The package does not fetch, parse Axios, or render styled UI — wire your HTTP client to `ApiError` and own the template.

## License

MIT
