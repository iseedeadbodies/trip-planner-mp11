import { describe, it, expect } from 'vitest'
import forecast from './fixtures/forecast-tbilisi.json'
import { normalizeDaily, dayScore, scoreLabel, bestDay } from './weekend.js'

describe('normalizeDaily', () => {
  it('по дню на каждую дату', () => {
    const days = normalizeDaily(forecast.daily)
    expect(days).toHaveLength(forecast.daily.time.length)
    expect(days[0].date).toBe(forecast.daily.time[0])
  })
  it('секунды солнца → часы', () => {
    const days = normalizeDaily({ time: ['2027-01-01'], sunshine_duration: [36000] })
    expect(days[0].sunHours).toBe(10)
  })
  it('пропуски → null', () => {
    const days = normalizeDaily({ time: ['2027-01-01'], temperature_2m_max: [null] })
    expect(days[0].tMax).toBeNull()
  })
  it('мусор → []', () => {
    expect(normalizeDaily(null)).toEqual([])
  })
})

describe('dayScore', () => {
  it('идеальный день — 100', () => {
    expect(dayScore({ tMax: 22, precip: 0, wind: 10, sunHours: 8 })).toBe(100)
  })
  it('холод снижает оценку', () => {
    expect(dayScore({ tMax: 8, precip: 0, wind: 0 })).toBe(70)
  })
  it('дождь снижает оценку', () => {
    expect(dayScore({ tMax: 20, precip: 50, wind: 0 })).toBe(80)
  })
  it('сильный ветер', () => {
    expect(dayScore({ tMax: 20, precip: 0, wind: 40 })).toBe(90)
  })
  it('не ниже 0', () => {
    expect(dayScore({ tMax: -30, precip: 100, wind: 90 })).toBe(0)
  })
  it('нет температуры → null', () => {
    expect(dayScore({ precip: 10 })).toBeNull()
  })
})

describe('scoreLabel / bestDay', () => {
  it('подписи', () => {
    expect(scoreLabel(85)).toBe('отлично')
    expect(scoreLabel(null)).toBe('нет данных')
  })
  it('лучший день — самый тёплый без ветра', () => {
    const days = [
      { date: 'a', tMax: 5 },
      { date: 'b', tMax: 20 },
      { date: 'c', tMax: 20 },
    ]
    expect(bestDay(days).date).toBe('b')
  })
  it('пусто → null', () => {
    expect(bestDay([])).toBeNull()
  })
})
