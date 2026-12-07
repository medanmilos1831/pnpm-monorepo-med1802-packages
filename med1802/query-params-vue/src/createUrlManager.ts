import qs from 'qs'
import { useRouter } from 'vue-router'
import { sharedQueue } from './createQueue'
import type { ParamsUrlConfigValue } from './types'

type Query = Record<string, any>

function isPlainObject(value: unknown): value is Query {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function createUrlManager(config: ParamsUrlConfigValue) {
  const { sync } = config
  const id = config.id ?? null
  const clearOnUnmount = config.clearOnUnmount ?? true
  const omit = config.omit ?? []
  const history = config.history ?? 'push'

  const router = useRouter()
  const ownerPath = router.currentRoute.value.path

  function readQuery(): Query {
    return qs.parse(qs.stringify(router.currentRoute.value.query))
  }

  function omitFromQuery(query: Query): Query {
    if (!omit.length) return query

    if (!id) {
      const next = { ...query }
      for (const key of omit) delete next[key]
      return next
    }

    if (!isPlainObject(query[id])) return query

    const scope = { ...query[id] }
    for (const key of omit) delete scope[key]
    const next = { ...query }
    if (Object.keys(scope).length) next[id] = scope
    else delete next[id]
    return next
  }

  function pushQuery(query: Query) {
    const next = qs.parse(qs.stringify(omitFromQuery(query)), { depth: 0 }) as Query
    if (qs.stringify(next) === qs.stringify(router.currentRoute.value.query)) return
    const navigate = history === 'replace' ? router.replace : router.push
    return navigate({ query: next })
  }

  function scopeFromQuery(query: Query): Query {
    if (!id) return query
    return isPlainObject(query[id]) ? query[id] : {}
  }

  function updateUrl(params: Record<string, any>, managedKeys: string[] = Object.keys(params)) {
    return sharedQueue.enqueue(() => {
      const query = readQuery()

      if (id) {
        // Replace scope entirely so cleared/empty keys disappear from the URL.
        if (Object.keys(params).length) query[id] = { ...params }
        else delete query[id]
      } else {
        for (const key of managedKeys) {
          if (key in params) query[key] = params[key]
          else delete query[key]
        }
      }

      return pushQuery(query)
    })
  }


  function clearUrl(keys: string[] = []) {
    return sharedQueue.enqueue(() => {
      const query = readQuery()

      if (id) {
        delete query[id]
      } else {
        for (const key of keys) delete query[key]
      }

      return pushQuery(query)
    })
  }

  function destroy(keys?: string[]) {
    if (!sync || !clearOnUnmount) return
    if (router.currentRoute.value.path !== ownerPath) return
    return clearUrl(keys)
  }

  return {
    updateUrl,
    clearUrl,
    destroy,

    get windowSearch() {
      return qs.parse(window.location.search, { ignoreQueryPrefix: true }) as Query
    },
    get scope() {
      return scopeFromQuery(readQuery())
    },
    get scopeFromWindow() {
      return scopeFromQuery(this.windowSearch)
    },
  }
}

export { createUrlManager }
