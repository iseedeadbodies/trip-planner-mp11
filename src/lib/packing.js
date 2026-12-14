// Задача варианта 2 (Грузия): чек-лист вещей по прогнозу. Чистая функция.
// Зонт — если хотя бы в один день вероятность осадков ≥ 50 %.
// Куртка — если хотя бы в один день максимальная температура < 10 °C.

export const RAIN_LIMIT = 50
export const COLD_LIMIT = 10

const BASE = [
  { id: 'passport', label: 'Паспорт / удостоверение' },
  { id: 'money', label: 'Карта и наличные' },
  { id: 'charger', label: 'Зарядка для телефона' },
]

// days: [{ date, tMax, precip }] — дни с прогнозом.
// Возвращает [{ id, label, reason? }]: базовые вещи + зависящие от погоды.
export function packingList(days) {
  const list = BASE.map((x) => ({ ...x }))
  if (!Array.isArray(days)) return list
  const valid = days.filter((d) => d && typeof d === 'object')

  const rainy = valid.filter((d) => typeof d.precip === 'number' && d.precip >= RAIN_LIMIT)
  if (rainy.length > 0) {
    list.push({ id: 'umbrella', label: 'Зонт', reason: `осадки ≥ ${RAIN_LIMIT} %: ${rainy.map((d) => d.date).join(', ')}` })
  }

  const cold = valid.filter((d) => typeof d.tMax === 'number' && d.tMax < COLD_LIMIT)
  if (cold.length > 0) {
    list.push({ id: 'jacket', label: 'Тёплая куртка', reason: `t° < ${COLD_LIMIT}: ${cold.map((d) => d.date).join(', ')}` })
  }
  return list
}

export const hasItem = (list, id) => Array.isArray(list) && list.some((x) => x.id === id)
