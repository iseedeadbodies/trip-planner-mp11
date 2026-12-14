// Блок страницы со своим состоянием загрузки и ошибки.
export default function Block({ title, state, children }) {
  return (
    <section className="block">
      <h2>{title}</h2>
      {state.status === 'loading' && <p className="muted">Загрузка…</p>}
      {state.status === 'error' && (
        <p className="error">Не удалось загрузить: {state.error?.message || 'неизвестная ошибка'}</p>
      )}
      {state.status === 'ok' && children(state.value)}
    </section>
  )
}
