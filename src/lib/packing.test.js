import { describe, it, expect } from 'vitest'
import forecast from './fixtures/forecast-tbilisi.json'
import { normalizeDaily } from './weekend.js'
import { packingList, hasItem } from './packing.js'

const ids = (list) => list.map((x) => x.id)

describe('packingList', () => {
  it('без прогноза — только базовые вещи', () => {
    expect(ids(packingList([]))).toEqual(['passport', 'money', 'charger'])
    expect(ids(packingList(null))).toEqual(['passport', 'money', 'charger'])
  })
  it('осадки ровно 50 % → зонт', () => {
    expect(hasItem(packingList([{ date: '2027-05-01', tMax: 20, precip: 50 }]), 'umbrella')).toBe(true)
  })
  it('осадки 49 % → без зонта', () => {
    expect(hasItem(packingList([{ date: '2027-05-01', tMax: 20, precip: 49 }]), 'umbrella')).toBe(false)
  })
  it('t° 9.9 → куртка, t° ровно 10 → без куртки', () => {
    expect(hasItem(packingList([{ date: 'a', tMax: 9.9, precip: 0 }]), 'jacket')).toBe(true)
    expect(hasItem(packingList([{ date: 'a', tMax: 10, precip: 0 }]), 'jacket')).toBe(false)
  })
  it('пропуски в данных не дают вещей', () => {
    expect(ids(packingList([{ date: 'a', tMax: null, precip: null }, null]))).toHaveLength(3)
  })
  it('в причине перечислены дни', () => {
    const list = packingList([
      { date: '2027-05-01', tMax: 5, precip: 80 },
      { date: '2027-05-02', tMax: 20, precip: 10 },
      { date: '2027-05-03', tMax: 7, precip: 60 },
    ])
    expect(list.find((x) => x.id === 'umbrella').reason).toContain('2027-05-01, 2027-05-03')
    expect(list.find((x) => x.id === 'jacket').reason).toContain('2027-05-01, 2027-05-03')
  })
  it('декабрьский Тбилиси из fixtures — куртка, без зонта', () => {
    const list = packingList(normalizeDaily(forecast.daily))
    expect(hasItem(list, 'jacket')).toBe(true)
    expect(hasItem(list, 'umbrella')).toBe(false)
  })
  it('вызовы не делят общие объекты', () => {
    const a = packingList([])
    a[0].label = 'X'
    expect(packingList([])[0].label).not.toBe('X')
  })
})
