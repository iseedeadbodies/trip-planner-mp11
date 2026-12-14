import { cached, getJson } from './cache.js'
import { buildGraph } from '../lib/borders.js'

const URL = 'https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json'

// Набор стран — 1 раз за сессию (память + sessionStorage, только нужные поля).
export function loadCountries() {
  return cached(
    'countries',
    Infinity,
    async () => {
      const data = await getJson(URL, 'Список стран')
      if (!Array.isArray(data)) throw new Error('Список стран: неожиданный ответ')
      return data.map((c) => ({
        cca3: c.cca3,
        cca2: c.cca2,
        name: c.translations?.rus?.common || c.name?.common || c.cca3,
        capital: Array.isArray(c.capital) ? c.capital : [],
        currencies: c.currencies || {},
        borders: Array.isArray(c.borders) ? c.borders : [],
      }))
    },
    { storage: 'session' },
  )
}

let graphCache = null
export async function loadGraph() {
  const list = await loadCountries()
  if (!graphCache || graphCache.list !== list) graphCache = { list, graph: buildGraph(list) }
  return graphCache.graph
}
