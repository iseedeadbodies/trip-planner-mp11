import { describe, it, expect } from 'vitest'
import countries from './fixtures/countries.json'
import { buildGraph, neighbors, shortestPath, bordersCount } from './borders.js'

const graph = buildGraph(countries)

describe('buildGraph', () => {
  it('Грузия граничит с ARM, AZE, RUS, TUR', () => {
    expect(graph.GEO).toEqual(['ARM', 'AZE', 'RUS', 'TUR'])
  })
  it('острова есть в графе без соседей', () => {
    expect(graph.JPN).toEqual([])
  })
  it('рёбра симметричны', () => {
    const g = buildGraph([{ cca3: 'AAA', borders: ['BBB'] }, { cca3: 'BBB', borders: [] }])
    expect(g.BBB).toEqual(['AAA'])
  })
  it('не массив → пустой граф', () => {
    expect(buildGraph(null)).toEqual({})
  })
  it('убирает петли и повторы', () => {
    const g = buildGraph([{ cca3: 'AAA', borders: ['AAA', 'BBB', 'BBB'] }])
    expect(g.AAA).toEqual(['BBB'])
  })
})

describe('shortestPath', () => {
  it('KAZ → GEO через Россию', () => {
    expect(shortestPath(graph, 'KAZ', 'GEO')).toEqual(['KAZ', 'RUS', 'GEO'])
  })
  it('страна сама в себя', () => {
    expect(shortestPath(graph, 'KAZ', 'KAZ')).toEqual(['KAZ'])
  })
  it('до острова пути нет', () => {
    expect(shortestPath(graph, 'KAZ', 'JPN')).toBeNull()
  })
  it('неизвестная страна → null', () => {
    expect(shortestPath(graph, 'KAZ', 'XXX')).toBeNull()
  })
  it('строчные коды тоже работают', () => {
    expect(shortestPath(graph, 'kaz', 'rus')).toEqual(['KAZ', 'RUS'])
  })
  it('KAZ → FRA — 4 границы', () => {
    expect(bordersCount(shortestPath(graph, 'KAZ', 'FRA'))).toBe(4)
  })
})

describe('neighbors / bordersCount', () => {
  it('neighbors возвращает копию', () => {
    const n = neighbors(graph, 'GEO')
    n.push('XXX')
    expect(graph.GEO).not.toContain('XXX')
  })
  it('bordersCount(null) → null', () => {
    expect(bordersCount(null)).toBeNull()
  })
})
