/* Date, time, phone, text formatting, and CSV export utilities. */

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
export const DAY_NAMES = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}

export function toISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function todayISO() {
  return toISO(new Date())
}
export function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() + n)
  return toISO(d)
}
export function dayKey(iso) {
  return DAYS[(new Date(`${iso}T00:00:00`).getDay() + 6) % 7]
}
export function toMinutes(t) {
  const [h, m] = String(t).split(':').map(Number)
  return h * 60 + m
}
export function fromMinutes(n) {
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
}
export function nowMin() {
  const n = new Date()
  return n.getHours() * 60 + n.getMinutes()
}
export function nowStamp() {
  return `${todayISO()}T${fromMinutes(nowMin())}`
}

export function formatTime(t) {
  const [h, m] = t.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
/* "2026-12-01T08:50" → "01 Dec 2026 • 08:50 AM" */
export function formatStamp(stamp) {
  const [date, time] = stamp.split('T')
  const d = new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  return `${d} • ${formatTime(time).padStart(8, '0')}`
}

/* "0774128890" → "077 412 8890" */
export function formatPhone(p) {
  return /^\d{10}$/.test(p) ? `${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6)}` : p
}
export function initials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')
}
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/* Download rows as a CSV file (with a BOM so Excel reads it as UTF-8). */
export function downloadCsv(filename, rows) {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = rows.map((r) => r.map(cell).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}
