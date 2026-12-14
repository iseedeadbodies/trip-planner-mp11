import { cached, getJson, HOUR } from './cache.js'

const URL = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/kzt.json'

// Курсы к тенге — 24 часа. { date, rates: { gel: 0.0055, ... } }
export function loadRates() {
  return cached('rates:kzt', 24 * HOUR, async () => {
    const data = await getJson(URL, 'Курсы валют')
    if (!data || typeof data.kzt !== 'object') throw new Error('Курсы валют: неожиданный ответ')
    return { date: data.date, rates: data.kzt }
  })
}
