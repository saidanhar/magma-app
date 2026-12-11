import { useCallback, useEffect, useState } from 'react'

export function useAsync(fn, deps = []) {
  const [reloadKey, setReloadKey] = useState(0)
  const depsKey = JSON.stringify([...deps, reloadKey])
  const [state, setState] = useState({ data: null, error: null, settledKey: null })

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    const activeKey = depsKey
    Promise.resolve()
      .then(() => fn())
      .then((data) => {
        if (!cancelled) setState({ data, error: null, settledKey: activeKey })
      })
      .catch((error) => {
        if (!cancelled) setState({ data: null, error, settledKey: activeKey })
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depsKey])

  const loading = state.settledKey !== depsKey
  return {
    data: loading ? null : state.data,
    error: loading ? null : state.error,
    loading,
    reload,
  }
}
