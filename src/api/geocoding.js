import { cached, getJson, HOUR } from './cache.js'
import { pickCapital } from '../lib/trip.js'

// Столица → координаты. Координаты не меняются, кешируем на 24 часа.
export function loadCapital(capitalName, cca2) {
  const url =
    'https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&name=' +
    encodeURIComponent(capitalName)
  return cached(`geo:${capitalName}:${cca2}`, 24 * HOUR, async () => {
    const data = await getJson(url, 'Геокодинг')
    const place = pickCapital(data?.results, cca2)
    if (!place) throw new Error(`Геокодинг: «${capitalName}» не найдена в стране ${cca2}`)
    return place
  })
}
