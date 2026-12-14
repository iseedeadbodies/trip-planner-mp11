import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loadCountries } from '../api/countries.js'
import { addDays, currencyOf, encodeTrip, MAX_TRIP_DAYS, tripDates } from '../lib/trip.js'
import { todayUtc } from '../api/trip.js'

export const DEFAULT_COUNTRY = 'GEO' // вариант 2 — Грузия

function datesError(start, end) {
  if (!start || !end) return 'Укажите даты начала и конца'
  const dates = tripDates(start, end)
  if (dates === null) {
    if (tripDates(start, start) === null || tripDates(end, end) === null) return 'Неверная дата'
    return `Поездка не может быть длиннее ${MAX_TRIP_DAYS} дней`
  }
  if (dates.length === 0) return 'Дата конца раньше даты начала'
  return null
}

export default function NewTripPage() {
  const navigate = useNavigate()
  const [countries, setCountries] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [query, setQuery] = useState('')
  const [code, setCode] = useState(DEFAULT_COUNTRY)
  const [start, setStart] = useState(() => addDays(todayUtc(), 7))
  const [end, setEnd] = useState(() => addDays(todayUtc(), 11))
  const [daily, setDaily] = useState('100')
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    loadCountries().then(setCountries, (e) => setLoadError(e.message))
  }, [])

  const sorted = useMemo(
    () => (countries ? [...countries].sort((a, b) => a.name.localeCompare(b.name, 'ru')) : []),
    [countries],
  )
  const q = query.trim().toLowerCase()
  const found = q
    ? sorted.filter((c) => c.name.toLowerCase().includes(q) || c.cca3.toLowerCase() === q)
    : sorted
  const selected = countries?.find((c) => c.cca3 === code)
  const currency = selected ? currencyOf(selected) : null

  const dErr = datesError(start, end)
  const dailyNum = Number(daily)
  const dailyErr = daily === '' || !Number.isFinite(dailyNum) || dailyNum < 0 ? 'Сумма в день — число ≥ 0' : null
  const countryErr = selected ? null : 'Выберите страну'
  const days = dErr ? 0 : tripDates(start, end).length

  function submit(e) {
    e.preventDefault()
    setTouched(true)
    if (dErr || dailyErr || countryErr) return
    navigate('/trip' + encodeTrip({ country: code, start, end, daily: dailyNum }))
  }

  return (
    <form className="block form" onSubmit={submit} noValidate>
      <h1>Новая поездка</h1>

      <label>
        Страна (поиск по названию)
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="например, Грузия" />
      </label>
      {loadError && <p className="error">Не удалось загрузить список стран: {loadError}</p>}
      {!countries && !loadError && <p className="muted">Загрузка стран…</p>}
      {countries && (
        <select size={6} value={code} onChange={(e) => setCode(e.target.value)}>
          {found.map((c) => (
            <option key={c.cca3} value={c.cca3}>
              {c.name} ({c.cca3})
            </option>
          ))}
        </select>
      )}
      {selected && (
        <p className="muted">
          Выбрано: <b>{selected.name}</b>, валюта: {currency || 'нет данных'}
        </p>
      )}

      <div className="row">
        <label>
          Начало
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          Конец
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
      </div>
      {dErr ? <p className="error">{dErr}</p> : <p className="muted">Дней в поездке: {days}</p>}

      <label>
        Сумма в день{currency ? `, ${currency}` : ''}
        <input type="number" min="0" step="any" value={daily} onChange={(e) => setDaily(e.target.value)} />
      </label>
      {touched && dailyErr && <p className="error">{dailyErr}</p>}
      {touched && countryErr && <p className="error">{countryErr}</p>}

      <button type="submit">Спланировать</button>
    </form>
  )
}
