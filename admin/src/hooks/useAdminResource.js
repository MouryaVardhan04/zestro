import { useCallback, useEffect, useState } from 'react'
import { http } from '../services/http'

const EMPTY_QUERY = {}

const normalize = (raw) => {
  if (Array.isArray(raw)) return raw
  if (Array.isArray(raw?.data)) return raw.data
  if (Array.isArray(raw?.items)) return raw.items
  return []
}

const useAdminResource = ({ endpoint, query = EMPTY_QUERY, immediate = true }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchRows = useCallback(async (overrideQuery = {}) => {
    if (!endpoint) return
    setLoading(true)
    setError('')
    try {
      const response = await http.get(endpoint, { params: { ...query, ...overrideQuery } })
      setRows(normalize(response.data))
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to load')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [endpoint, query])

  useEffect(() => {
    if (immediate) fetchRows()
  }, [fetchRows, immediate])

  return { rows, setRows, loading, error, fetchRows }
}

export default useAdminResource
