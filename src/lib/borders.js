// Граф сухопутных границ и поиск в ширину (контракт МП7).
// Чистые функции: без fetch, state и JSX.

// Граф: { CCA3: [соседи CCA3, ...] }. Рёбра делаются симметричными,
// петли и повторы убираются, соседи сортируются.
export function buildGraph(countries) {
  const graph = {}
  if (!Array.isArray(countries)) return graph
  const add = (a, b) => {
    if (!graph[a]) graph[a] = new Set()
    if (b) graph[a].add(b)
  }
  for (const c of countries) {
    if (!c || typeof c.cca3 !== 'string') continue
    const code = c.cca3.toUpperCase()
    add(code)
    for (const b of Array.isArray(c.borders) ? c.borders : []) {
      if (typeof b !== 'string') continue
      const nb = b.toUpperCase()
      if (nb === code) continue
      add(code, nb)
      add(nb, code)
    }
  }
  const result = {}
  for (const k of Object.keys(graph)) result[k] = [...graph[k]].sort()
  return result
}

export function neighbors(graph, code) {
  if (!graph || typeof code !== 'string') return []
  return graph[code.toUpperCase()] ? [...graph[code.toUpperCase()]] : []
}

// Кратчайший путь по суше: массив кодов от from до to включительно.
// from === to → [from]; пути нет или страны нет в графе → null.
export function shortestPath(graph, from, to) {
  if (!graph || typeof from !== 'string' || typeof to !== 'string') return null
  const start = from.toUpperCase()
  const goal = to.toUpperCase()
  if (!graph[start] || !graph[goal]) return null
  if (start === goal) return [start]

  const prev = { [start]: null }
  const queue = [start]
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]
    for (const nb of graph[cur] || []) {
      if (nb in prev) continue
      prev[nb] = cur
      if (nb === goal) {
        const path = [goal]
        let p = cur
        while (p !== null) {
          path.unshift(p)
          p = prev[p]
        }
        return path
      }
      queue.push(nb)
    }
  }
  return null
}

// Количество границ на пути (рёбер): null → null.
export function bordersCount(path) {
  return Array.isArray(path) && path.length > 0 ? path.length - 1 : null
}
