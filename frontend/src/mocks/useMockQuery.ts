import { useCallback, useEffect, useState } from 'react'

export type MockStatus = 'loading' | 'ready' | 'error'

/**
 * Simula una consulta con latencia para poder ver los estados de carga y error.
 * Añade ?estado=error a la URL para ver el estado de error.
 * TODO: sustituir por la llamada real al catálogo cuando exista la API.
 */
export function useMockQuery<T>(data: T, delay = 450): { status: MockStatus; data: T | null; retry: () => void } {
  const [status, setStatus] = useState<MockStatus>('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    setStatus('loading')
    const id = setTimeout(() => {
      const forceError = new URLSearchParams(window.location.search).get('estado') === 'error' && attempt === 0
      setStatus(forceError ? 'error' : 'ready')
    }, delay)
    return () => clearTimeout(id)
  }, [attempt, delay])
  const retry = useCallback(() => setAttempt(a => a + 1), [])
  return { status, data: status === 'ready' ? data : null, retry }
}
