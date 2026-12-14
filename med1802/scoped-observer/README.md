# @med1802/scoped-observer

Channel/topic event bus on native `EventTarget`. Zero dependencies.

Declare a fixed **channel → topic** tree once, then communicate with `dispatch` / `subscribe` using `channel` + `topic` + `type`. Useful for cross-module messaging, late subscribers, gated events, and lightweight middleware — without pulling in a full state library.

**3.x** is a breaking rewrite. See [Migrating from 2.x](#migrating-from-2x).

## Install

```bash
npm i @med1802/scoped-observer
```

## Mental model

```
channel: app
├── topic: auth
│   ├── type: login      → key "auth:login"
│   └── type: logout     → key "auth:logout"
└── topic: cart
    ├── type: updated    → key "cart:updated"
    └── type: cleared    → key "cart:cleared"
```

| Concept | Role |
|---|---|
| **channel** | Isolation boundary. One `EventTarget` per channel. |
| **topic** | Named area inside a channel (`auth`, `cart`, …). Holds history + middleware per type. |
| **type** | Concrete event name on a topic (`login`, `updated`, …). |
| **key** | Internal `topic:type` string used for listeners and history. |

Important rules:

- History is stored **per key** — `cart:updated` and `cart:cleared` do not share a stack.
- Events do **not** bubble across topics or channels.
- The tree is fixed at `createObserver(...)` time. Unknown paths hit `fallback`.

## Define the tree

```ts
import { createObserver } from '@med1802/scoped-observer'

const observer = createObserver(({ channel, fallback }) => {
  // Called when dispatch / subscribe / middleware target an unknown path
  fallback(({ channel, topic, type, action }) => {
    console.error(`[observer] unknown ${action}`, { channel, topic, type })
  })

  channel('app', ({ topic }) => {
    topic('auth', {
      beforeDispatch: ({ payload, preventDefault }) => {
        // Block empty login attempts before they hit history / subscribers
        if (!payload?.userId) preventDefault()
      },
    })

    topic('cart', {
      historyStack: 20, // keep last 20 events per type key (default: 10)
    })
  })

  channel('analytics', ({ topic }) => {
    topic('page')
  })
})
```

Duplicate channel or topic names log `console.error` and are ignored.

## Dispatch & subscribe

```ts
const unsubscribe = observer.subscribe({
  channel: 'app',
  topic: 'cart',
  type: 'updated',
  callback: ({ payload, src }) => {
    console.log('cart changed', payload, 'from', src)
  },
})

observer.dispatch({
  channel: 'app',
  topic: 'cart',
  type: 'updated',
  payload: { itemCount: 3, total: 42.5 },
  src: 'CartService', // optional — useful for tracing
})

unsubscribe()
```

Dispatch flow:

1. Resolve topic (missing → `fallback`)
2. Run topic `beforeDispatch` (may `preventDefault`)
3. If there is at least one live subscriber for that key, run middleware chain (may `break`); otherwise skip middleware (`slot` is live-only)
4. Push to per-key history
5. Emit to live subscribers

## History & late subscribers

Use `history` when a subscriber mounts after events already fired (e.g. a panel that opens later).

```ts
// Earlier somewhere:
observer.dispatch({
  channel: 'app',
  topic: 'auth',
  type: 'login',
  payload: { userId: 'u_42', role: 'admin' },
  src: 'AuthService',
})

// Later — replay the last event, then keep listening live
observer.subscribe({
  channel: 'app',
  topic: 'auth',
  type: 'login',
  history: 1,
  callback: ({ payload }) => {
    // First call: replayed login
    // Later calls: live logins
    setCurrentUser(payload)
  },
})
```

| `history` | Behavior |
|---|---|
| omitted / `0` | live only |
| `number` | replay last N stored events for that key, then listen |

`slot` (middleware scratchpad) is **live-only**. History replay callbacks do not include `slot`.

## Gate events with `beforeDispatch`

```ts
topic('auth', {
  beforeDispatch: ({ key, payload, src, preventDefault }) => {
    if (key === 'auth:logout' && src === 'SessionTimeout') {
      // allow
      return
    }
    if (!payload?.userId) {
      preventDefault() // stops middleware, history, and emit
    }
  },
})
```

## Middleware

Middleware runs **before** history store and emit, and only when the key has at least one live subscriber. Use it for validation, enrichment via `slot`, or short-circuiting delivery.

```ts
observer.middleware({
  channel: 'app',
  topic: 'cart',
  type: 'updated',
  handler: ({ setState, skip, break: breakChain, prev }) => {
    // Enrich the live slot (subscribers see it as `slot` on live events)
    setState((prev) => ({
      ...(typeof prev === 'object' && prev ? prev : {}),
      validatedAt: Date.now(),
    }))

    if (prev?.isSkipped) {
      // previous mid opted out — decide what to do
    }
  },
})

observer.middleware({
  channel: 'app',
  topic: 'cart',
  type: 'updated',
  handler: ({ setState, skip, break: breakChain }) => {
    // Example: drop spammy updates
    if (isRateLimited()) {
      breakChain() // stop remaining mids + cancel delivery
      return
    }

    // Example: mark this mid as skipped (blocks further setState from *this* mid)
    if (!shouldEnrich()) {
      skip()
      return
    }

    setState((prev) => ({ ...(prev as object), enriched: true }))
  },
})

observer.subscribe({
  channel: 'app',
  topic: 'cart',
  type: 'updated',
  callback: ({ payload, slot }) => {
    // `slot` present only on live dispatch (after middleware)
    console.log(payload, slot)
  },
})
```

| Handler API | Description |
|---|---|
| `setState(updater)` | Write middleware slot state for this key |
| `skip()` | Mark this mid skipped; block further `setState` from it |
| `break()` | Stop remaining mids and cancel delivery |
| `prev?.isSkipped` | Whether the previous mid called `skip()` |

## Multiple channels

Channels are fully isolated. Same topic/type names in different channels never collide.

```ts
channel('app', ({ topic }) => {
  topic('notifications')
})

channel('admin', ({ topic }) => {
  topic('notifications') // separate EventTarget + history
})

observer.dispatch({
  channel: 'admin',
  topic: 'notifications',
  type: 'created',
  payload: { id: 'n_1', severity: 'high' },
})
// app.notifications subscribers are not notified
```

## Cleanup with `destroy`

```ts
observer.destroy()
// Idempotent. Clears listeners, middleware, history, and channels.

observer.dispatch({ channel: 'app', topic: 'cart', type: 'updated', payload: {} })
// throws: Observer has been destroyed
```

## API reference

### `createObserver(init)`

| Method | Description |
|---|---|
| `channel(name, define)` | Register a channel; `define` registers its topics |
| `fallback(handler)` | Unknown channel/topic for `dispatch` / `subscribe` / `middleware` |

### `topic(name, config?)`

| Config | Default | Description |
|---|---|---|
| `historyStack` | `10` | Max stored events **per type key** |
| `beforeDispatch` | — | Gate with `preventDefault()` |

### Client methods

| Method | Returns |
|---|---|
| `dispatch({ channel, topic, type, payload, src? })` | `void` |
| `subscribe({ channel, topic, type, callback, history? })` | `unsubscribe` |
| `middleware({ channel, topic, type, handler })` | `unsubscribe` |
| `destroy()` | `void` |

## Migrating from 2.x

3.x replaces nested `scope` paths with `channel` / `topic` / `type`.

| 2.x | 3.x |
|---|---|
| `scope('app', …)` | `channel('app', ({ topic }) => …)` |
| path `app.dashboard` | `channel` + `topic` + `type` |
| `replay` | `history` (number) |
| — | middleware + `slot` |

Vue bindings (`@med1802/scoped-observer-vue` 2.x) target this 3.x API. React bindings (`scoped-observer-react`) still target 2.x and need a separate update.

## License

MIT
