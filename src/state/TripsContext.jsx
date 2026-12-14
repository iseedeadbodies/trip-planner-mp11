import { createContext, useContext, useEffect, useReducer } from 'react'
import { initialTrips, tripsReducer } from '../lib/trip.js'

const KEY = 'trips:v1'
const TripsContext = createContext(null)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initialTrips
    const saved = JSON.parse(raw)
    if (!saved || !Array.isArray(saved.trips)) return initialTrips
    // пропускаем сохранённое через редьюсер — битые записи отсеются
    return saved.trips.reduce((s, trip) => tripsReducer(s, { type: 'ADD', trip }), initialTrips)
  } catch {
    return initialTrips
  }
}

export function TripsProvider({ children }) {
  const [state, dispatch] = useReducer(tripsReducer, undefined, load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      // localStorage недоступен (приватный режим, переполнение) — работаем без сохранения
    }
  }, [state])
  return <TripsContext.Provider value={{ state, dispatch }}>{children}</TripsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTrips() {
  return useContext(TripsContext)
}
