import { useEffect, useState } from 'react'

// Состояние одного промиса: { status: 'loading' | 'ok' | 'error', value, error }
export function usePromise(promise) {
  const [state, setState] = useState({ status: 'loading' })
  useEffect(() => {
    if (!promise) return
    let alive = true
    setState({ status: 'loading' })
    promise.then(
      (value) => alive && setState({ status: 'ok', value }),
      (error) => alive && setState({ status: 'error', error }),
    )
    return () => {
      alive = false
    }
  }, [promise])
  return promise ? state : { status: 'idle' }
}
