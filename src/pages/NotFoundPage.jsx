import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="block">
      <h1>404 — страница не найдена</h1>
      <p><Link to="/">Спланировать новую поездку</Link></p>
    </div>
  )
}
