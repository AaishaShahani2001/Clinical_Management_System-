export function getFilters(query = {}, allowedKeys = []) {
  return allowedKeys.reduce((filters, key) => {
    const value = query[key]
    if (value === undefined || value === null || value === '') return filters
    filters[key] = String(value).trim()
    return filters
  }, {})
}

export function parseDateBound(value, endOfDay = false) {
  if (!value) return null
  const raw = String(value).trim()
  const date = raw.length <= 10 ? new Date(`${raw}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`) : new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date
}
