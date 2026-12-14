import { cached, getJson, MINUTE } from './cache.js'
import { normalizeDaily } from '../lib/weekend.js'

// Прогноз — 30 минут.
export function loadForecast({ lat, lon }, dates) {
  if (!dates.length) return Promise.resolve([])
  const start = dates[0]
  const end = dates[dates.length - 1]
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&daily=temperature_2m_max,precipitation_probability_max,sunshine_duration,wind_speed_10m_max' +
    `&timezone=auto&start_date=${start}&end_date=${end}`
  return cached(`forecast:${lat},${lon}:${start}:${end}`, 30 * MINUTE, async () => {
    const data = await getJson(url, 'Прогноз')
    return normalizeDaily(data?.daily)
  })
}
