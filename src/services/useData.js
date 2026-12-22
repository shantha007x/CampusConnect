import { useState, useEffect } from 'react'
import api, { messageOf } from './api'
import { useAuth } from '@/context/AuthContext'

// Fetch related resources together, keyed by route inputs and signed-in identity.
export function useData(...paths) {
  const { user, isLoading } = useAuth()
  const [revision, setRevision] = useState(0)
  const key = JSON.stringify([paths.filter(Boolean), user?.id, revision])
  const [result, setResult] = useState({})
  useEffect(() => {
    if (isLoading) return
    const controller = new AbortController()
    const { signal } = controller
    const start = setTimeout(async () => {
      try {
        const responses = await Promise.all(JSON.parse(key)[0].map((path) => api.get(path, { signal })))
        if (!signal.aborted) setResult({ key, data: Object.assign({}, ...responses.map((r) => r.data)) })
      } catch (error) {
        if (!signal.aborted) setResult({ key, error: messageOf(error) })
      }
    }, 0)
    return () => {
      clearTimeout(start)
      controller.abort()
    }
  }, [key, isLoading])
  return {
    ...(result.key === key && !isLoading ? result : { loading: true }),
    reload: () => setRevision((n) => n + 1),
  }
}
