// Кеш с временем жизни: память + localStorage (или sessionStorage).
// Одинаковые запросы, идущие одновременно, склеиваются в один.

const memory = new Map()
const inflight = new Map()

export const MINUTE = 60 * 1000
export const HOUR = 60 * MINUTE

function storage(kind) {
  try {
    return kind === 'session' ? window.sessionStorage : window.localStorage
  } catch {
    return null
  }
}

function readStored(key, kind) {
  const s = storage(kind)
  if (!s) return null
  try {
    const raw = s.getItem('cache:' + key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeStored(key, entry, kind) {
  const s = storage(kind)
  if (!s) return
  try {
    s.setItem('cache:' + key, JSON.stringify(entry))
  } catch {
    // переполнение хранилища — работаем только с памятью
  }
}

// cached(key, ttlMs, loader, { storage: 'local' | 'session' | 'memory' })
export async function cached(key, ttl, loader, opts = {}) {
  const kind = opts.storage || 'local'
  const now = Date.now()

  let entry = memory.get(key)
  if (!entry && kind !== 'memory') {
    entry = readStored(key, kind)
    if (entry) memory.set(key, entry)
  }
  if (entry && now - entry.time < ttl) return entry.value

  if (inflight.has(key)) return inflight.get(key)
  const p = (async () => {
    try {
      const value = await loader()
      const fresh = { time: Date.now(), value }
      memory.set(key, fresh)
      if (kind !== 'memory') writeStored(key, fresh, kind)
      return value
    } finally {
      inflight.delete(key)
    }
  })()
  inflight.set(key, p)
  return p
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// fetch JSON с понятными ошибками
export async function getJson(url, what) {
  let res
  try {
    res = await fetch(url)
  } catch {
    throw new ApiError(`${what}: нет соединения с сервером`, 0)
  }
  if (res.status === 404) throw new ApiError(`${what}: данных нет (404)`, 404)
  if (!res.ok) throw new ApiError(`${what}: ошибка сервера ${res.status}`, res.status)
  if (res.status === 204) return null
  try {
    return await res.json()
  } catch {
    throw new ApiError(`${what}: сервер вернул не JSON`, res.status)
  }
}
