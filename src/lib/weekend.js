// Оценка погоды по дню (контракт МП8). Чистые функции.

// Ответ Open-Meteo daily → массив дней { date, tMax, precip, sunHours, wind }.
export function normalizeDaily(daily) {
  if (!daily || !Array.isArray(daily.time)) return []
  const num = (arr, i) => {
    const v = Array.isArray(arr) ? arr[i] : null
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  }
  return daily.time.map((date, i) => {
    const sun = num(daily.sunshine_duration, i)
    return {
      date,
      tMax: num(daily.temperature_2m_max, i),
      precip: num(daily.precipitation_probability_max, i),
      sunHours: sun === null ? null : Math.round((sun / 3600) * 10) / 10,
      wind: num(daily.wind_speed_10m_max, i),
    }
  })
}

// Оценка дня 0–100. Нет температуры → null.
// Идеал 18–26 °C; −3 за каждый градус вне диапазона;
// −0.4 за каждый % вероятности осадков; ветер > 30 км/ч: −1 за км/ч;
// +1 за каждый солнечный час сверх 6 (не больше +5).
export function dayScore(day) {
  if (!day || typeof day.tMax !== 'number' || !Number.isFinite(day.tMax)) return null
  let score = 100
  const t = day.tMax
  if (t < 18) score -= (18 - t) * 3
  if (t > 26) score -= (t - 26) * 3
  if (typeof day.precip === 'number') score -= Math.max(0, day.precip) * 0.4
  if (typeof day.wind === 'number' && day.wind > 30) score -= day.wind - 30
  if (typeof day.sunHours === 'number' && day.sunHours > 6) score += Math.min(5, day.sunHours - 6)
  return Math.round(Math.min(100, Math.max(0, score)))
}

export function scoreLabel(score) {
  if (typeof score !== 'number') return 'нет данных'
  if (score >= 80) return 'отлично'
  if (score >= 60) return 'хорошо'
  if (score >= 40) return 'так себе'
  return 'плохо'
}

// Лучший день: максимальная оценка, при равенстве — более ранний.
export function bestDay(days) {
  if (!Array.isArray(days)) return null
  let best = null
  for (const d of days) {
    const s = dayScore(d)
    if (s === null) continue
    if (!best || s > best.score) best = { ...d, score: s }
  }
  return best
}
