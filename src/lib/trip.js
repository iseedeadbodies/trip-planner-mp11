// Контракт МП11 «Планировщик поездки». Только чистые функции.
// Даты — строки «ГГГГ-ММ-ДД», расчёт в UTC.
// Курсы — объект «код строчными → сколько стоит 1 ₸».

export const MAX_TRIP_DAYS = 30
export const FORECAST_DAYS = 15
const DAY_MS = 24 * 60 * 60 * 1000
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100

// «ГГГГ-ММ-ДД» → миллисекунды UTC; неверная дата (формат, 30 февраля) → null
export function parseDate(s) {
  if (typeof s !== 'string') return null
  const m = DATE_RE.exec(s)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const ms = Date.UTC(y, mo - 1, d)
  const dt = new Date(ms)
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null
  return ms
}

export function formatDate(ms) {
  return new Date(ms).toISOString().slice(0, 10)
}

export function addDays(date, n) {
  const ms = parseDate(date)
  return ms === null ? null : formatDate(ms + n * DAY_MS)
}

export function tripDates(start, end) {
  const a = parseDate(start)
  const b = parseDate(end)
  if (a === null || b === null) return null
  if (b < a) return []
  const count = Math.round((b - a) / DAY_MS) + 1
  if (count > MAX_TRIP_DAYS) return null
  const dates = []
  for (let i = 0; i < count; i++) dates.push(formatDate(a + i * DAY_MS))
  return dates
}

export function currencyOf(country) {
  const cur = country && country.currencies
  if (!cur || typeof cur !== 'object') return null
  const codes = Object.keys(cur).map((c) => c.toUpperCase()).sort()
  if (codes.length === 0) return null
  const cca2 = typeof country.cca2 === 'string' ? country.cca2.toUpperCase() : ''
  const own = cca2 ? codes.filter((c) => c.startsWith(cca2)) : []
  return own.length > 0 ? own[0] : codes[0]
}

export function toKzt(amount, code, rates) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return null
  if (typeof code !== 'string' || code === '') return null
  if (code.toUpperCase() === 'KZT') return round2(amount)
  const rate = rates ? rates[code.toLowerCase()] : undefined
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) return null
  return round2(amount / rate)
}

export function tripBudget({ dailyLocal, days, code, rates, extraKzt = 0 } = {}) {
  if (typeof dailyLocal !== 'number' || !Number.isFinite(dailyLocal) || dailyLocal < 0) return null
  if (!Number.isInteger(days) || days < 0) return null
  if (typeof extraKzt !== 'number' || !Number.isFinite(extraKzt) || extraKzt < 0) return null
  const totalLocal = round2(dailyLocal * days)
  const kzt = toKzt(totalLocal, code, rates)
  if (kzt === null) return null
  return { totalLocal, totalKzt: round2(kzt + extraKzt) }
}

export function pickCapital(results, cca2) {
  if (!Array.isArray(results) || typeof cca2 !== 'string') return null
  const cc = cca2.toUpperCase()
  const same = results.filter(
    (r) => r && typeof r.country_code === 'string' && r.country_code.toUpperCase() === cc,
  )
  const place = same.find((r) => r.feature_code === 'PPLC') || same[0]
  if (!place) return null
  return { name: place.name, lat: place.latitude, lon: place.longitude }
}

export function holidaysInTrip(holidays, dates) {
  if (!Array.isArray(holidays) || !Array.isArray(dates)) return []
  const inTrip = new Set(dates)
  const seen = new Set()
  const result = []
  for (const h of holidays) {
    if (!h || !inTrip.has(h.date) || seen.has(h.date)) continue
    seen.add(h.date)
    result.push({ date: h.date, name: h.name })
  }
  return result
}

export function splitByForecast(dates, today) {
  const forecast = []
  const beyond = []
  const t = parseDate(today)
  if (!Array.isArray(dates) || t === null) return { forecast, beyond }
  const last = t + FORECAST_DAYS * DAY_MS
  for (const d of dates) {
    const ms = parseDate(d)
    if (ms === null || ms < t) continue
    if (ms <= last) forecast.push(d)
    else beyond.push(d)
  }
  return { forecast, beyond }
}

export function pluralRu(n, [one, few, many]) {
  const a = Math.abs(Math.trunc(n))
  const d100 = a % 100
  const d10 = a % 10
  if (d100 >= 11 && d100 <= 14) return many
  if (d10 === 1) return one
  if (d10 >= 2 && d10 <= 4) return few
  return many
}

export function routeLabel(path) {
  if (!Array.isArray(path) || path.length === 0) return 'Только самолётом'
  if (path.length === 1) return 'Вы уже здесь'
  const n = path.length - 1
  return `По суше: ${n} ${pluralRu(n, ['граница', 'границы', 'границ'])}`
}

// ---------- Сохранённые поездки ----------

export const MAX_TRIPS = 10
export const initialTrips = { trips: [] }

const validDaily = (d) => typeof d === 'number' && Number.isFinite(d) && d >= 0

export function tripsReducer(state, action) {
  if (!state || !Array.isArray(state.trips) || !action) return state
  switch (action.type) {
    case 'ADD': {
      const trip = action.trip
      if (!trip || trip.id === undefined || trip.id === null) return state
      const dates = tripDates(trip.start, trip.end)
      if (!dates || dates.length < 1 || dates.length > MAX_TRIP_DAYS) return state
      if (typeof trip.country !== 'string' || trip.country === '') return state
      if (state.trips.length >= MAX_TRIPS) return state
      if (state.trips.some((t) => t.id === trip.id)) return state
      if (state.trips.some((t) => t.country === trip.country && t.start === trip.start)) return state
      const trips = [...state.trips, { ...trip }].sort((a, b) =>
        a.start < b.start ? -1 : a.start > b.start ? 1 : 0,
      )
      return { ...state, trips }
    }
    case 'REMOVE': {
      if (!state.trips.some((t) => t.id === action.id)) return state
      return { ...state, trips: state.trips.filter((t) => t.id !== action.id) }
    }
    case 'SET_DAILY': {
      if (!validDaily(action.daily)) return state
      if (!state.trips.some((t) => t.id === action.id)) return state
      return {
        ...state,
        trips: state.trips.map((t) => (t.id === action.id ? { ...t, daily: action.daily } : t)),
      }
    }
    default:
      return state
  }
}

// ---------- Поездка в адресе ----------

export function encodeTrip(trip) {
  const p = new URLSearchParams()
  p.set('c', trip.country)
  p.set('s', trip.start)
  p.set('e', trip.end)
  p.set('d', String(trip.daily ?? 0))
  return '?' + p.toString()
}

export function decodeTrip(search) {
  if (typeof search !== 'string') return null
  const p = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const country = p.get('c')
  const start = p.get('s')
  const end = p.get('e')
  if (!country || !/^[A-Z]{3}$/.test(country)) return null
  const dates = tripDates(start, end)
  if (!dates || dates.length === 0) return null
  const raw = p.get('d')
  const n = raw === null || raw.trim() === '' ? NaN : Number(raw)
  const daily = validDaily(n) ? n : 0
  return { country, start, end, daily }
}
