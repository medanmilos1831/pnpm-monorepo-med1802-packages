# @med1802/query-params-vue

Headless Vue 3 URL query state. Compose state modules, sync them to the router query, scope them by `id` and restore them on back/forward.

## Install

```bash
npm i @med1802/query-params-vue
```

Peers: `vue` (^3), `vue-router` (^4 or ^5). Ships ES modules (for bundlers such as Vite).

Call `useQueryParams` inside a component `setup()` of an app with the router installed.

## Quick start

A module owns its refs and tells `useQueryParams` which keys go to the URL:

```ts
// useSearch.ts
import { ref } from 'vue'
import type { ParamsModule } from '@med1802/query-params-vue'

export function useSearch() {
  const q = ref('')

  const module: ParamsModule = {
    install({ defineState, onLoad, onPop }) {
      defineState(() => ({ q }))
      const apply = (url: Record<string, unknown>) => {
        q.value = typeof url.q === 'string' ? url.q : ''
      }
      onLoad(apply)
      onPop(apply)
    },
  }

  return { q, module }
}
```

```vue
<script setup lang="ts">
import { useQueryParams } from '@med1802/query-params-vue'
import { useSearch } from './useSearch'

const { q, module } = useSearch()

const { select } = useQueryParams({ id: 'users' }).use(module).start()
const state = select((s) => s)
</script>

<template>
  <input v-model="q" />
  <pre>{{ state }}</pre>
</template>
```

Typing `john` gives `?users[q]=john`. Reloading or going back restores it.

## API

### `useQueryParams(config?)`

| Option           | Default  | Description                                                   |
| ---------------- | -------- | ------------------------------------------------------------- |
| `id`             | none     | Scope: keys are written under `?id[key]=…` instead of the root |
| `sync`           | `true`   | Write state to the URL                                        |
| `clearOnUnmount` | `true`   | Remove the instance keys from the URL on unmount              |
| `omit`           | `[]`     | Keys kept in state but never written to the URL               |
| `history`        | `'push'` | `'push'` or `'replace'` navigation                            |

Returns `{ use, start }`.

### `use(module)`

Registers a module. Chainable: `.use(a).use(b).start()`.

### `start(setup?)`

Hydrates every module from the URL and starts syncing. Returns `{ select }`.

`setup` receives `{ useEffect }`:

```ts
useQueryParams()
  .use(filter)
  .use(pagination)
  .start(({ useEffect }) => {
    useEffect(() => pagination.setFirst(), { id: 'filter' })
  })
```

`useEffect(callback, deps?)` runs on user changes, never on hydration (load or back/forward). The callback gets `{ key, current, previous, state, id }`.

| `deps`              | Runs when                                      |
| ------------------- | ---------------------------------------------- |
| none / `{}`         | any key changes                                |
| `{ id }`            | a key of the module with that `defineId` changes |
| `{ props }`         | one of the listed keys changes                 |
| `{ id, props }`     | both match                                     |

### `select(callback)`

Returns a `ComputedRef` of `callback(state)`. Empty values (`''`, `null`, `undefined`, `NaN`, `[]`) are removed from `state`.

### Module install API

`install(kit)` receives:

- `defineState(() => ({ key: ref }))`: refs whose values are synced. Keys must be unique within an instance.
- `defineId(id)`: effect group label for this module (used by `useEffect` deps).
- `onLoad(callback)`: called once on `start()` with the URL values of this module's keys.
- `onPop(callback)`: called on back/forward with the same slice.

Callbacks only receive keys present in the URL. Reset absent keys yourself, otherwise cleared values stay stale after back/forward.
