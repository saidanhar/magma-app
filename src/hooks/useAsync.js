import { useCallback, useEffect, useState } from 'react'

export function useAsync(fn, deps = []) {
  const [reloadKey, setReloadKey] = useState(0)
  const [state, setState] = useState({ data: null, loading: true, error: null })

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.resolve()
      .then(() => {
        if (!cancelled) setState((prev) => ({ data: prev.data, loading: true, error: null }))
        return fn()
      })
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (!cancelled) setState({ data: null, loading: false, error })
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey])

  return { ...state, reload }
}
