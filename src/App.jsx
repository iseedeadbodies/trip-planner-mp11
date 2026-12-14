import { NavLink, Route, Routes } from 'react-router-dom'
import { TripsProvider } from './state/TripsContext.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import NewTripPage from './pages/NewTripPage.jsx'
import TripPage from './pages/TripPage.jsx'
import TripsPage from './pages/TripsPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

export default function App() {
  return (
    <TripsProvider>
      <header className="top">
        <strong>✈ Планировщик поездки</strong>
        <nav>
          <NavLink to="/" end>Новая поездка</NavLink>
          <NavLink to="/trips">Мои поездки</NavLink>
        </nav>
      </header>
      <main>
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<NewTripPage />} />
            <Route path="/trip" element={<TripPage />} />
            <Route path="/trips" element={<TripsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </main>
    </TripsProvider>
  )
}
