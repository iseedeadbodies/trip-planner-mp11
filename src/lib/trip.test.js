import { describe, it, expect } from 'vitest'
import countries from './fixtures/countries.json'
import geocoding from './fixtures/geocoding-tbilisi.json'
import holidays from './fixtures/holidays-2027-GE.json'
import ratesFile from './fixtures/rates-kzt.json'
import {
  MAX_TRIP_DAYS, tripDates, currencyOf, toKzt, tripBudget, pickCapital,
  holidaysInTrip, splitByForecast, pluralRu, routeLabel,
  MAX_TRIPS, initialTrips, tripsReducer, encodeTrip, decodeTrip,
} from './trip.js'

const byCode = (c) => countries.find((x) => x.cca3 === c)
const rates = ratesFile.kzt
const FORMS = ['граница', 'границы', 'границ']

describe('tripDates', () => {
  it('MAX_TRIP_DAYS = 30', () => expect(MAX_TRIP_DAYS).toBe(30))
  it('даты включительно', () => {
    expect(tripDates('2027-03-01', '2027-03-03')).toEqual(['2027-03-01', '2027-03-02', '2027-03-03'])
  })
  it('один день', () => expect(tripDates('2027-03-01', '2027-03-01')).toEqual(['2027-03-01']))
  it('через конец февраля и года', () => {
    expect(tripDates('2028-02-28', '2028-03-01')).toEqual(['2028-02-28', '2028-02-29', '2028-03-01'])
    expect(tripDates('2026-12-31', '2027-01-01')).toHaveLength(2)
  })
  it('конец раньше начала → []', () => expect(tripDates('2027-03-05', '2027-03-01')).toEqual([]))
  it('ровно 30 дней — можно', () => expect(tripDates('2027-01-01', '2027-01-30')).toHaveLength(30))
  it('больше 30 дней → null', () => expect(tripDates('2027-01-01', '2027-01-31')).toBeNull())
  it('30 февраля → null', () => expect(tripDates('2027-02-30', '2027-03-02')).toBeNull())
  it('неверный формат → null', () => {
    expect(tripDates('2027-3-1', '2027-03-02')).toBeNull()
    expect(tripDates(undefined, '2027-03-02')).toBeNull()
  })
})

describe('currencyOf', () => {
  it('Грузия → GEL', () => expect(currencyOf(byCode('GEO'))).toBe('GEL'))
  it('Панама: PAB и USD → PAB', () => expect(currencyOf(byCode('PAN'))).toBe('PAB'))
  it('Палестина: своей нет → первая по алфавиту', () => {
    expect(currencyOf({ cca2: 'PS', currencies: { JOD: {}, ILS: {}, EGP: {} } })).toBe('EGP')
  })
  it('несколько своих → первая по алфавиту', () => {
    expect(currencyOf({ cca2: 'CU', currencies: { CUP: {}, CUC: {}, USD: {} } })).toBe('CUC')
  })
  it('валют нет → null', () => {
    expect(currencyOf({ cca2: 'AQ', currencies: {} })).toBeNull()
    expect(currencyOf(byCode('ATA'))).toBeNull()
  })
})

describe('toKzt и tripBudget', () => {
  it('сумма ÷ курс, 2 знака', () => expect(toKzt(1, 'USD', { usd: 0.002 })).toBe(500))
  it('код в любом регистре', () => expect(toKzt(10, 'gel', { gel: 0.005 })).toBe(2000))
  it('KZT → та же сумма', () => expect(toKzt(1500, 'KZT', {})).toBe(1500))
  it('нет курса → null', () => expect(toKzt(100, 'XXX', rates)).toBeNull())
  it('нет кода → null', () => expect(toKzt(100, null, rates)).toBeNull())
  it('курс лари из fixtures', () => {
    expect(toKzt(100, 'GEL', rates)).toBe(Math.round((100 / rates.gel) * 100) / 100)
  })
  it('бюджет', () => {
    expect(tripBudget({ dailyLocal: 150, days: 5, code: 'USD', rates: { usd: 0.002 } }))
      .toEqual({ totalLocal: 750, totalKzt: 375000 })
  })
  it('бюджет с extraKzt', () => {
    expect(tripBudget({ dailyLocal: 10, days: 2, code: 'USD', rates: { usd: 0.002 }, extraKzt: 50000 }))
      .toEqual({ totalLocal: 20, totalKzt: 60000 })
  })
  it('отрицательная сумма / дробные дни / нет курса → null', () => {
    expect(tripBudget({ dailyLocal: -1, days: 2, code: 'USD', rates })).toBeNull()
    expect(tripBudget({ dailyLocal: 1, days: 2.5, code: 'USD', rates })).toBeNull()
    expect(tripBudget({ dailyLocal: 1, days: 2, code: 'XXX', rates })).toBeNull()
  })
})

describe('pickCapital', () => {
  it('Тбилиси из ответа геокодинга', () => {
    expect(pickCapital(geocoding.results, 'GE')).toEqual({ name: 'Tbilisi', lat: 41.69143, lon: 44.83412 })
  })
  it('Paris: выбирается страна, а не первое место', () => {
    const results = [
      { name: 'Paris', latitude: 33.66, longitude: -95.55, country_code: 'US', feature_code: 'PPLA2' },
      { name: 'Paris', latitude: 48.85, longitude: 2.35, country_code: 'FR', feature_code: 'PPLC' },
    ]
    expect(pickCapital(results, 'FR')).toEqual({ name: 'Paris', lat: 48.85, lon: 2.35 })
  })
  it('без PPLC — первое со своей страной', () => {
    const results = [
      { name: 'A', latitude: 1, longitude: 1, country_code: 'XX', feature_code: 'PPLC' },
      { name: 'B', latitude: 2, longitude: 2, country_code: 'GE', feature_code: 'PPL' },
    ]
    expect(pickCapital(results, 'GE')).toEqual({ name: 'B', lat: 2, lon: 2 })
  })
  it('ничего → null', () => {
    expect(pickCapital([], 'GE')).toBeNull()
    expect(pickCapital(undefined, 'GE')).toBeNull()
  })
})

describe('holidaysInTrip', () => {
  it('праздники Грузии на Пасху 2027', () => {
    const dates = tripDates('2027-04-29', '2027-05-03')
    expect(holidaysInTrip(holidays, dates).map((h) => h.date))
      .toEqual(['2027-04-30', '2027-05-01', '2027-05-02', '2027-05-03'])
  })
  it('без повторов дат — остаётся первая запись', () => {
    const list = [{ date: '2027-01-01', name: 'A', x: 1 }, { date: '2027-01-01', name: 'B' }]
    expect(holidaysInTrip(list, ['2027-01-01'])).toEqual([{ date: '2027-01-01', name: 'A' }])
  })
  it('не массив → []', () => expect(holidaysInTrip(null, ['2027-01-01'])).toEqual([]))
})

describe('splitByForecast', () => {
  it('сегодня + 15 — ещё прогноз, +16 — уже нет', () => {
    const dates = tripDates('2027-03-14', '2027-03-18')
    expect(splitByForecast(dates, '2027-03-01')).toEqual({
      forecast: ['2027-03-14', '2027-03-15', '2027-03-16'],
      beyond: ['2027-03-17', '2027-03-18'],
    })
  })
  it('всё далеко', () => {
    expect(splitByForecast(['2027-12-01'], '2027-03-01')).toEqual({ forecast: [], beyond: ['2027-12-01'] })
  })
})

describe('pluralRu и routeLabel', () => {
  it.each([
    [1, 'граница'], [2, 'границы'], [4, 'границы'], [5, 'границ'], [11, 'границ'],
    [14, 'границ'], [20, 'границ'], [21, 'граница'], [22, 'границы'], [111, 'границ'],
  ])('%i → %s', (n, form) => expect(pluralRu(n, FORMS)).toBe(form))
  it('null → только самолётом', () => expect(routeLabel(null)).toBe('Только самолётом'))
  it('одна страна → вы уже здесь', () => expect(routeLabel(['KAZ'])).toBe('Вы уже здесь'))
  it('KAZ → FRA', () => expect(routeLabel(['KAZ', 'RUS', 'POL', 'DEU', 'FRA'])).toBe('По суше: 4 границы'))
  it('одна граница', () => expect(routeLabel(['KAZ', 'RUS'])).toBe('По суше: 1 граница'))
})

describe('tripsReducer', () => {
  const t1 = { id: 'a', country: 'GEO', start: '2027-05-01', end: '2027-05-05', daily: 100 }
  const t2 = { id: 'b', country: 'TUR', start: '2027-03-01', end: '2027-03-05', daily: 50 }
  it('константы', () => {
    expect(MAX_TRIPS).toBe(10)
    expect(initialTrips).toEqual({ trips: [] })
  })
  it('ADD сортирует по дате начала и не меняет исходный state', () => {
    const s1 = tripsReducer(initialTrips, { type: 'ADD', trip: t1 })
    const s2 = tripsReducer(s1, { type: 'ADD', trip: t2 })
    expect(s2.trips.map((t) => t.id)).toEqual(['b', 'a'])
    expect(s1.trips).toHaveLength(1)
    expect(initialTrips.trips).toHaveLength(0)
  })
  it('повтор id или «страна + начало» — тот же объект', () => {
    const s1 = tripsReducer(initialTrips, { type: 'ADD', trip: t1 })
    expect(tripsReducer(s1, { type: 'ADD', trip: { ...t1, country: 'ARM' } })).toBe(s1)
    expect(tripsReducer(s1, { type: 'ADD', trip: { ...t1, id: 'z' } })).toBe(s1)
  })
  it('неверные даты — тот же объект', () => {
    expect(tripsReducer(initialTrips, { type: 'ADD', trip: { ...t1, end: '2027-04-01' } })).toBe(initialTrips)
    expect(tripsReducer(initialTrips, { type: 'ADD', trip: { ...t1, end: '2027-07-01' } })).toBe(initialTrips)
  })
  it('не больше 10', () => {
    let s = initialTrips
    for (let i = 1; i <= 11; i++) {
      const day = String(i).padStart(2, '0')
      s = tripsReducer(s, { type: 'ADD', trip: { id: i, country: 'GEO', start: `2027-06-${day}`, end: `2027-06-${day}`, daily: 0 } })
    }
    expect(s.trips).toHaveLength(10)
  })
  it('REMOVE и SET_DAILY', () => {
    const s1 = tripsReducer(initialTrips, { type: 'ADD', trip: t1 })
    expect(tripsReducer(s1, { type: 'SET_DAILY', id: 'a', daily: 200 }).trips[0].daily).toBe(200)
    expect(tripsReducer(s1, { type: 'SET_DAILY', id: 'a', daily: -5 })).toBe(s1)
    expect(tripsReducer(s1, { type: 'REMOVE', id: 'a' }).trips).toEqual([])
    expect(tripsReducer(s1, { type: 'REMOVE', id: 'nope' })).toBe(s1)
    expect(s1.trips[0].daily).toBe(100)
  })
  it('неизвестное действие — тот же объект', () => {
    expect(tripsReducer(initialTrips, { type: 'WHAT' })).toBe(initialTrips)
  })
})

describe('encodeTrip / decodeTrip', () => {
  const trip = { country: 'TUR', start: '2027-03-01', end: '2027-03-05', daily: 1500 }
  it('кодирование', () => expect(encodeTrip(trip)).toBe('?c=TUR&s=2027-03-01&e=2027-03-05&d=1500'))
  it('туда и обратно', () => expect(decodeTrip(encodeTrip(trip))).toEqual(trip))
  it('страна не из трёх заглавных → null', () => {
    expect(decodeTrip('?c=tur&s=2027-03-01&e=2027-03-05&d=1')).toBeNull()
    expect(decodeTrip('?c=TURK&s=2027-03-01&e=2027-03-05&d=1')).toBeNull()
  })
  it('неверные даты → null', () => {
    expect(decodeTrip('?c=TUR&s=2027-02-30&e=2027-03-05&d=1')).toBeNull()
    expect(decodeTrip('?c=TUR&s=2027-03-05&e=2027-03-01&d=1')).toBeNull()
  })
  it('неверная сумма → 0', () => {
    expect(decodeTrip('?c=TUR&s=2027-03-01&e=2027-03-05&d=abc').daily).toBe(0)
    expect(decodeTrip('?c=TUR&s=2027-03-01&e=2027-03-05&d=-3').daily).toBe(0)
    expect(decodeTrip('?c=TUR&s=2027-03-01&e=2027-03-05').daily).toBe(0)
  })
})
