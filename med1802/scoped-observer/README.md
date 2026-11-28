# @med1802/scoped-observer

Lightweight channel/topic event observer built on native `EventTarget`. Zero dependencies.

Define channels and topics once, then `dispatch` / `subscribe` by `channel` + `topic` + `type`. Supports history replay, per-topic `beforeDispatch`, middleware (`setState` / `skip` / `break`), and `destroy()`.

**Current version: 3.x** — breaking rewrite. See [Migrating from 2.x](#migrating-from-2x).

## Install

```bash
npm i @med1802/scoped-observer
```

## Mental model

```
channel: rts
├── topic: dnevnik
│   └── type: update   → key "dnevnik:update"
└── topic: sport
    └── type: score    → key "sport:score"
```

- One `EventTarget` per **channel**
- Event keys are `topic:type`
- History is stored **per key** (not shared across types on a topic)
- Events do **not** bubble across topics/channels
- The channel/topic tree is fixed at `createObserver(...)` time

## Quick start

```ts
import { createObserver } from '@med1802/scoped-observer'

const observer = createObserver(({ channel, fallback }) => {
  fallback(({ channel, topic, type, action }) => {
    console.error(`[observer] unknown ${action}`, { channel, topic, type })
  })

  channel('rts', ({ topic }) => {
    topic('dnevnik')
    topic('sport', { historyStack: 5 })
  })
})

observer.subscribe({
  channel: 'rts',
  topic: 'sport',
  type: 'score',
  history: 1,
  callback: ({ payload, src, slot }) => {
    console.log(payload, src, slot)
  },
})

observer.dispatch({
  channel: 'rts',
  topic: 'sport',
  type: 'score',
  payload: { home: 1, away: 0 },
  src: 'ScoreBoard',
})

observer.destroy()
```

## API

### `createObserver(init)`

`init` receives:

| Method | Description |
|---|---|
| `channel(name, define)` | Register a channel; `define` registers topics |
| `fallback(handler)` | Called when `dispatch` / `subscribe` / `middleware` hit an unknown channel/topic |

Duplicate channel/topic names log `console.error` and are ignored.

### `topic(name, config?)`

| Config | Description |
|---|---|
| `historyStack` | Max stored events **per type key** (default `10`) |
| `beforeDispatch` | Gate with `preventDefault()` before middleware / store / emit |

### `observer.dispatch({ channel, topic, type, payload, src? })`

1. Resolve topic (missing → `fallback`)
2. Run topic `beforeDispatch` (may prevent)
3. Run middleware chain (may `break` delivery)
4. Push to per-key history (trimmed by `historyStack`)
5. Emit to live subscribers

### `observer.subscribe({ channel, topic, type, callback, history? })`

| `history` | Behavior |
|---|---|
| omitted / `0` | live only |
| `number` | replay last N stored events for that key, then listen |

Returns unsubscribe.  
`slot` is **live-only** (middleware scratchpad). History replay omits `slot`.

### `observer.middleware({ channel, topic, type, handler })`

Runs before history store / emit.

| Handler API | Description |
|---|---|
| `setState(updater)` | Write middleware slot state for this key |
| `skip()` | Mark this mid skipped; block further `setState` from it |
| `break()` | Stop remaining mids and cancel delivery |
| `prev?.isSkipped` | Whether the previous mid called `skip()` |

### `observer.destroy()`

Unsubscribes listeners, clears middleware/history, deletes channels. Idempotent.  
Later `dispatch` / `subscribe` / `middleware` throw: `Observer has been destroyed`.

## Migrating from 2.x

3.x replaces nested `scope` paths with `channel` / `topic` / `type`.

| 2.x | 3.x |
|---|---|
| `scope('app', …)` | `channel('app', ({ topic }) => …)` |
| path `app.dashboard` | `channel` + `topic` + `type` |
| `replay` | `history` (number) |
| — | middleware + `slot` |

Vue / React bindings (`scoped-observer-vue`, `scoped-observer-react`) still target 2.x and need a separate update for 3.x.

## License

MIT
