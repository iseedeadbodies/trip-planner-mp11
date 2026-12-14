import { cached, getJson, HOUR } from './cache.js'

// Праздники страны за год — 24 часа. 404 / 204 → { available: false }.
export function loadHolidaysYear(year, cca2) {
  const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/${cca2}`
  return cached(`holidays:${year}:${cca2}`, 24 * HOUR, async () => {
    try {
      const data = await getJson(url, 'Праздники')
      if (!Array.isArray(data)) return { available: false, list: [] }
      return { available: true, list: data.map((h) => ({ date: h.date, name: h.localName && h.name ? h.name : h.name || h.localName })) }
    } catch (e) {
      if (e.status === 404 || e.status === 400) return { available: false, list: [] }
      throw e
    }
  })
}

// Поездка может захватить два года — запрашиваем каждый одновременно.
export async function loadHolidays(cca2, dates) {
  const years = [...new Set(dates.map((d) => d.slice(0, 4)))]
  const parts = await Promise.all(years.map((y) => loadHolidaysYear(y, cca2)))
  return {
    available: parts.some((p) => p.available),
    list: parts.flatMap((p) => p.list),
  }
}
