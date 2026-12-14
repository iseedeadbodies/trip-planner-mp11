import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTrips } from '../state/TripsContext.jsx'
import { loadCountries } from '../api/countries.js'
import { encodeTrip, MAX_TRIPS, tripDates } from '../lib/trip.js'

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // запасной вариант для http и старых браузеров
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

export default function TripsPage() {
  const { state, dispatch } = useTrips()
  const [names, setNames] = useState({})
  const [copied, setCopied] = useState(null)

  useEffect(() => {
    loadCountries().then(
      (list) => setNames(Object.fromEntries(list.map((c) => [c.cca3, c.name]))),
      () => setNames({}), // без списка стран покажем коды
    )
  }, [])

  async function copy(trip) {
    const url = window.location.origin + '/trip' + encodeTrip(trip)
    const ok = await copyText(url)
    setCopied(ok ? trip.id : 'fail')
  }

  if (state.trips.length === 0) {
    return (
      <div className="block">
        <h1>Мои поездки</h1>
        <p>Сохранённых поездок пока нет.</p>
        <Link to="/">Спланировать поездку</Link>
      </div>
    )
  }

  return (
    <div className="block">
      <h1>
        Мои поездки ({state.trips.length} из {MAX_TRIPS})
      </h1>
      {copied === 'fail' && <p className="error">Не удалось скопировать ссылку</p>}
      <ul className="trips">
        {state.trips.map((t) => (
          <li key={t.id}>
            <Link to={'/trip' + encodeTrip(t)}>
              <b>{names[t.country] || t.country}</b> · {t.start} — {t.end} ({tripDates(t.start, t.end)?.length} дн.)
            </Link>
            <div className="row">
              <label>
                В день
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={t.daily}
                  onChange={(e) => dispatch({ type: 'SET_DAILY', id: t.id, daily: Number(e.target.value) })}
                />
              </label>
              <button onClick={() => copy(t)}>{copied === t.id ? 'Скопировано ✓' : 'Скопировать ссылку'}</button>
              <button className="danger" onClick={() => dispatch({ type: 'REMOVE', id: t.id })}>
                Удалить
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
