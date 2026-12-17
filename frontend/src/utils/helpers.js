export function initials(name = '') {
  const parts = name.replace(/^Dr\.?\s+/i, '').trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || 'U'
}

export function doctorShortName(name = '') {
  const parts = name.replace(/^Dr\.?\s+/i, '').trim().split(/\s+/)
  return `Dr. ${parts[parts.length - 1] ?? ''}`.trim()
}

export function firstName(name = '') {
  return name.trim().split(/\s+/)[0] ?? ''
}

export function nowStamp() {
  const d = new Date()
  const day = String(d.getDate()).padStart(2, '0')
  const month = d.toLocaleString('en-GB', { month: 'short' })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${day} ${month} · ${time}`
}

export function downloadCsv(filename, rows) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const escape = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// Maps clinic status text to the shared <StatusBadge /> variant.
export function statusVariant(status = '') {
  const s = status.toLowerCase()
  if (['completed'].includes(s)) return 'success'
  if (['scheduled', 'checked in', 'confirmed'].includes(s)) return s === 'confirmed' ? 'success' : 'info'
  if (['in progress', 'notes pending', 'no-show'].includes(s)) return 'warning'
  if (['cancelled'].includes(s)) return 'error'
  return 'neutral'
}
