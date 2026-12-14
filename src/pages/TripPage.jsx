import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { HOME, loadTrip } from '../api/trip.js'
import { loadCountries } from '../api/countries.js'
import { usePromise } from '../usePromise.js'
import Block from '../components/Block.jsx'
import {
  decodeTrip, encodeTrip, holidaysInTrip, MAX_TRIPS, routeLabel, tripBudget, tripDates, tripsReducer,
} from '../lib/trip.js'
import { dayScore, scoreLabel } from '../lib/weekend.js'
import { packingList } from '../lib/packing.js'
import { useTrips } from '../state/TripsContext.jsx'

const fmtMoney = (n) => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })

export default function TripPage() {
  const [params, setParams] = useSearchParams()
  const trip = decodeTrip('?' + params.toString())
  if (!trip) {
    return (
      <div className="block">
        <h1>Поездка не найдена</h1>
        <p className="error">В ссылке неверная страна или даты.</p>
        <Link to="/">Спланировать новую поездку</Link>
      </div>
    )
  }
  return <TripView trip={trip} setParams={setParams} />
}

function TripView({ trip, setParams }) {
  const { country: c, start, end, daily } = trip
  const dates = useMemo(() => tripDates(start, end), [start, end])
  const { state, dispatch } = useTrips()
  const [saveMsg, setSaveMsg] = useState('')

  // Запросы зависят только от страны и дат — изменение суммы в день их не запускает.
  const bundle = useMemo(() => loadTrip(c, dates), [c, dates])
  const p = useMemo(
    () => ({
      country: bundle.then((b) => b),
      weather: bundle.then((b) => b.weather.then((w) => ({ ...w, b }))),
      holidays: bundle.then((b) => b.holidays),
      route: bundle.then((b) => b.route),
      budget: bundle.then((b) => b.rates.then((r) => ({ ...r, code: b.code }))),
      names: loadCountries().then((list) => Object.fromEntries(list.map((x) => [x.cca3, x.name]))),
    }),
    [bundle],
  )
  const countryS = usePromise(p.country)
  const weatherS = usePromise(p.weather)
  const holidaysS = usePromise(p.holidays)
  const routeS = usePromise(p.route)
  const budgetS = usePromise(p.budget)
  const namesS = usePromise(p.names)

  function setDaily(value) {
    const n = Number(value)
    const next = { ...trip, daily: Number.isFinite(n) && n >= 0 ? n : 0 }
    setParams(new URLSearchParams(encodeTrip(next).slice(1)), { replace: true })
  }

  function save() {
    const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())
    const action = { type: 'ADD', trip: { id, country: c, start, end, daily } }
    // редьюсер чистый: проверяем заранее, примет ли он поездку
    if (tripsReducer(state, action) === state) {
      if (state.trips.length >= MAX_TRIPS) setSaveMsg(`Сохранено максимум ${MAX_TRIPS} поездок — удалите лишние`)
      else setSaveMsg('Такая поездка (страна + дата начала) уже сохранена')
      return
    }
    dispatch(action)
    setSaveMsg('Поездка сохранена в «Мои поездки»')
  }

  return (
    <div>
      <Block title="Направление" state={countryS}>
        {({ country }) => (
          <div className="head">
            <img src={`https://flagcdn.com/w80/${country.cca2.toLowerCase()}.png`} alt={`Флаг: ${country.name}`} width="80" />
            <div>
              <h1>{country.name}</h1>
              <p>
                {start} — {end} · {dates.length} дн.
              </p>
              <p className="muted">Столица: {country.capital[0] || 'нет данных'}</p>
            </div>
          </div>
        )}
      </Block>

      <div className="actions">
        <button onClick={save}>Сохранить поездку</button>
        {saveMsg && <span className="muted">{saveMsg}</span>}
      </div>

      <Block title="Маршрут из Казахстана" state={routeS}>
        {(path) => (
          <>
            <p>
              <b>{routeLabel(path)}</b>
            </p>
            {path && path.length > 1 && (
              <p className="muted">
                {path.map((code) => (namesS.status === 'ok' ? namesS.value[code] || code : code)).join(' → ')}
              </p>
            )}
            {!path && <p className="muted">Из {HOME} нет пути по суше.</p>}
          </>
        )}
      </Block>

      <Block title="Погода" state={weatherS}>
        {({ place, days, b }) => <Weather place={place} days={days} dates={dates} b={b} />}
      </Block>

      <Block title="Чек-лист вещей" state={weatherS}>
        {({ days }) => (
          <ul className="check">
            {packingList(days).map((item) => (
              <li key={item.id}>
                <label>
                  <input type="checkbox" /> {item.label}
                  {item.reason && <span className="muted"> — {item.reason}</span>}
                </label>
              </li>
            ))}
            {days.length === 0 && <li className="muted">Прогноза на даты поездки пока нет — погодные вещи появятся позже.</li>}
          </ul>
        )}
      </Block>

      <Block title="Праздники в поездке" state={holidaysS}>
        {({ available, list }) => {
          if (!available) return <p className="muted">Для этой страны нет данных о праздниках в Nager.Date.</p>
          const inTrip = holidaysInTrip(list, dates)
          if (inTrip.length === 0) return <p>На даты поездки праздников нет.</p>
          return (
            <ul>
              {inTrip.map((h) => (
                <li key={h.date}>
                  {h.date} — {h.name}
                </li>
              ))}
            </ul>
          )
        }}
      </Block>

      <Block title="Бюджет" state={budgetS}>
        {({ code, rates, date }) => {
          const budget = tripBudget({ dailyLocal: daily, days: dates.length, code, rates })
          return (
            <>
              <label>
                Сумма в день{code ? `, ${code}` : ''}
                <input type="number" min="0" step="any" value={daily} onChange={(e) => setDaily(e.target.value)} />
              </label>
              {!code && <p className="error">У страны нет валюты в наборе данных — бюджет не считается.</p>}
              {code && !budget && <p className="error">Нет курса {code} к тенге — бюджет не считается.</p>}
              {budget && (
                <p>
                  {fmtMoney(daily)} × {dates.length} дн. = <b>{fmtMoney(budget.totalLocal)} {code}</b> ≈{' '}
                  <b>{fmtMoney(budget.totalKzt)} ₸</b>
                  <br />
                  <span className="muted">курс на {date}</span>
                </p>
              )}
            </>
          )
        }}
      </Block>
    </div>
  )
}

function Weather({ place, days, dates, b }) {
  const byDate = Object.fromEntries(days.map((d) => [d.date, d]))
  const beyond = new Set(b.beyond)
  return (
    <>
      <p className="muted">
        {place.name}: {place.lat.toFixed(2)}, {place.lon.toFixed(2)}
      </p>
      <table>
        <thead>
          <tr>
            <th>Дата</th>
            <th>t° max</th>
            <th>Осадки</th>
            <th>Ветер</th>
            <th>Оценка</th>
          </tr>
        </thead>
        <tbody>
          {dates.map((date) => {
            const d = byDate[date]
            if (!d) {
              return (
                <tr key={date}>
                  <td>{date}</td>
                  <td colSpan={4} className="muted">
                    {beyond.has(date) ? 'прогноза пока нет' : 'дата уже прошла'}
                  </td>
                </tr>
              )
            }
            const s = dayScore(d)
            return (
              <tr key={date}>
                <td>{date}</td>
                <td>{d.tMax ?? '—'}°</td>
                <td>{d.precip ?? '—'} %</td>
                <td>{d.wind ?? '—'} км/ч</td>
                <td>
                  {s ?? '—'} · {scoreLabel(s)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}
