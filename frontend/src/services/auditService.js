import api from './api.js'

function readError(error, fallback) {
  return error?.response?.data?.message || fallback
}

export async function fetchAuditHistory(params = {}) {
  try {
    const response = await api.get('/audit-history', { params })
    return {
      ok: true,
      records: response.data?.data?.records || [],
      pagination: response.data?.data?.pagination || { page: 1, limit: 50, total: 0, totalPages: 1 },
      summary: response.data?.data?.summary || { total: 0, successful: 0, failed: 0, warning: 0 },
      filters: response.data?.data?.filters || { actors: [], roles: [], modules: [], actions: [] },
    }
  } catch (error) {
    return {
      ok: false,
      message: readError(error, 'Unable to load audit history.'),
      records: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
      summary: { total: 0, successful: 0, failed: 0, warning: 0 },
      filters: { actors: [], roles: [], modules: [], actions: [] },
    }
  }
}

export async function fetchAuditLogs(params = {}) {
  try {
    const response = await api.get('/audit-logs', { params })
    return {
      ok: true,
      records: response.data?.data?.records || [],
      pagination: response.data?.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
      summary: response.data?.data?.summary || { total: 0, successful: 0, failed: 0, warning: 0 },
      filters: response.data?.data?.filters || { actors: [], roles: [], modules: [], actions: [] },
    }
  } catch (error) {
    return {
      ok: false,
      message: readError(error, 'Unable to load audit logs.'),
      records: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
      summary: { total: 0, successful: 0, failed: 0, warning: 0 },
      filters: { actors: [], roles: [], modules: [], actions: [] },
    }
  }
}

export function optionList(values = []) {
  return values.filter(Boolean).map((value) => ({ value, label: value }))
}

export function rangeToDates(range, customStart, customEnd) {
  if (range === 'all') return {}
  if (range === 'custom') {
    return {
      ...(customStart ? { from: customStart } : {}),
      ...(customEnd ? { to: customEnd } : {}),
    }
  }

  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - (range === '30' ? 29 : 6))
  const format = (date) => {
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
  }
  return { from: format(start), to: format(end) }
}
