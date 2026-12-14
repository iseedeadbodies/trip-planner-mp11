import { loadCountries, loadGraph } from './countries.js'
import { loadCapital } from './geocoding.js'
import { loadForecast } from './forecast.js'
import { loadHolidays } from './holidays.js'
import { loadRates } from './rates.js'
import { splitByForecast, currencyOf } from '../lib/trip.js'
import { shortestPath } from '../lib/borders.js'

export const HOME = 'KAZ'

export function todayUtc() {
  return new Date().toISOString().slice(0, 10)
}

// Все данные поездки. Независимые ветки идут одновременно (Promise.allSettled):
//  страна → столица → координаты → прогноз
//  курсы
//  праздники
//  маршрут по суше (из того же набора стран)
export async function loadTrip(countryCode, dates) {
  const countries = await loadCountries()
  const country = countries.find((c) => c.cca3 === countryCode)
  if (!country) throw new Error(`Страна ${countryCode} не найдена`)

  const { forecast: fDates, beyond } = splitByForecast(dates, todayUtc())

  const capitalAndWeather = (async () => {
    const name = country.capital[0]
    if (!name) throw new Error('У страны нет столицы в наборе данных')
    const place = await loadCapital(name, country.cca2)
    const days = fDates.length ? await loadForecast(place, fDates) : []
    return { place, days }
  })()

  const weather = capitalAndWeather
  const rates = loadRates()
  const holidays = loadHolidays(country.cca2, dates)
  const route = loadGraph().then((g) => shortestPath(g, HOME, countryCode))

  // Промисы отдаются по отдельности: каждый блок страницы ждёт только свой.
  // all — общий итог через Promise.allSettled (ошибка одного не ломает другие).
  const all = Promise.allSettled([weather, rates, holidays, route])
  return { country, code: currencyOf(country), forecastDates: fDates, beyond, weather, rates, holidays, route, all }
}
