# @med1802/scoped-observer-vue

Vue 3 plugin and composables for [`@med1802/scoped-observer`](https://www.npmjs.com/package/@med1802/scoped-observer).

**2.x** targets scoped-observer **3.x** (`channel` / `topic` / `type`). See [Migrating from 1.x](#migrating-from-1x).

## Install

```bash
npm i @med1802/scoped-observer @med1802/scoped-observer-vue
```

Peers: `vue` (^3), `@med1802/scoped-observer` (^3.0.2).

## Quick start

```ts
import { createApp } from 'vue'
import { createObserverVue, useDispatch, useSubscribe } from '@med1802/scoped-observer-vue'

const observer = createObserverVue(({ channel, fallback }) => {
  fallback(({ channel, topic, type, action }) => {
    console.warn(`[observer] unknown ${action}`, { channel, topic, type })
  })

  channel('app', ({ topic }) => {
    topic('cart', { historyStack: 20 })
  })
})

createApp(App).use(observer).mount('#app')
```

```vue
<script setup lang="ts">
import { useDispatch, useSubscribe } from '@med1802/scoped-observer-vue'

const dispatch = useDispatch()

useSubscribe({
  channel: 'app',
  topic: 'cart',
  type: 'updated',
  history: 1,
  callback: ({ payload, slot }) => {
    // sync UI — `slot` only on live events
  },
})

function bump() {
  dispatch({
    channel: 'app',
    topic: 'cart',
    type: 'updated',
    src: 'CartPanel',
    payload: { itemCount: 3 },
  })
}
</script>
```

Install the plugin **before** any component that uses the composables.

## API

| Export | Description |
|---|---|
| `createObserverVue(init)` | Same `init` as core `createObserver`; returns a Vue plugin |
| `useObserver()` | Returns the full observer client |
| `useDispatch()` | Returns `observer.dispatch` |
| `useSubscribe(params)` | Subscribes; unsubscribes on unmount. Supports `history` |
| `useMiddleware(params)` | Registers middleware; unsubscribes on unmount |

Core details (`dispatch`, `subscribe`, `middleware`, `destroy`, channels/topics) live in the [`@med1802/scoped-observer` README](https://github.com/medanmilos1831/pnpm-monorepo-med1802-packages/tree/main/med1802/scoped-observer#readme).

## Notes

- Missing plugin → throws: call `app.use(createObserverVue(...))` first.
- Does not re-export core APIs — import those from `@med1802/scoped-observer`.
- Middleware only runs when the key has at least one live subscriber (core 3.0.2+).

## Migrating from 1.x

1.x targeted scoped-observer 2.x (`scope` paths + `replay` / `handler`).

| 1.x | 2.x |
|---|---|
| peer `@med1802/scoped-observer` ^2.3 | ^3.0.2 |
| `scope('app', …)` | `channel('app', ({ topic }) => …)` |
| `scope` / `replay` / `handler` | `channel` + `topic` + `type` / `history` / `callback` |
| — | `useObserver`, `useMiddleware` |
