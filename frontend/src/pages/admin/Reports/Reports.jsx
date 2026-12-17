/* Dashboard Charts & Reports — Oshani
   Pick a date range (and optionally one doctor); every chart, the summary strip
   and the report tables follow it. Tables export to CSV. */

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import DatePicker from '../../../components/common/DatePicker.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import Select from '../../../components/common/Select.jsx'
import TableCell from '../../../components/common/TableCell.jsx'
import TableHeader from '../../../components/common/TableHeader.jsx'
import TableRow from '../../../components/common/TableRow.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import InvoiceStatusBadge from '../../../components/project-specific/InvoiceStatusBadge.jsx'
import {
  INVOICE_STATUS,
  INVOICE_STATUSES,
  balanceDue,
  invoiceStatus,
  lkr,
  paidByInvoice,
} from '../../../features/other-modules/billing.js'
import { loadData } from '../../../features/other-modules/clinicData.js'
import {
  DAYS,
  DAY_NAMES,
  addDays,
  dayKey,
  downloadCsv,
  formatDate,
  formatTime,
  fromMinutes,
  plural,
  toMinutes,
  todayISO,
} from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'
import './Reports.css'

const sum = (list, f = (x) => x.amount) => list.reduce((s, x) => s + (f(x) || 0), 0)
const docName = (d) => (d ? `${d.title} ${d.fullName}` : 'Removed doctor')
const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000)
const shortDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const shortMoney = (v) => lkr(v, true)

const SERIES = [
  { key: 'collected', label: 'Collected', color: '#2563eb' },
  { key: 'invoiced', label: 'Invoiced', color: '#0d9488', dash: true },
]
const TABS = [
  { key: 'doctors', label: 'By Doctor' },
  { key: 'daily', label: 'Daily Summary' },
  { key: 'outstanding', label: 'Unpaid Invoices' },
]
/* Busy hours heatmap: one hue, light → dark */
const RAMP = ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a']
const EMPTY = '#f1f5f9'
const HOURS = Array.from({ length: 11 }, (_, i) => i + 8)

function niceMax(v) {
  if (v <= 0) return 1000
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}
const shortLkr = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : `${n}`)

/* Horizontal bar list with a total row */
function HBars({ rows, total, totalLabel, fmt = (v) => v }) {
  if (!total)
    return (
      <ul className="hbars">
        <li className="hbar-empty">Nothing in this period.</li>
      </ul>
    )
  const max = Math.max(...rows.map((r) => r.value))
  return (
    <ul className="hbars">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="hbar-top">
            <span className="hbar-label">
              {r.dot && <span className="dot" style={{ background: r.dot }} />}
              {r.label}
            </span>
            <span className="hbar-value">
              {fmt(r.value)}
              <em>{((r.value / total) * 100).toFixed(0)}%</em>
            </span>
          </div>
          <div className="hbar-track">
            <span
              className={r.value ? '' : 'zero'}
              style={{ width: `${max ? (r.value / max) * 100 : 0}%`, ...(r.bar ? { background: r.bar } : {}) }}
            />
          </div>
        </li>
      ))}
      <li className="hbar-total">
        <span>{totalLabel}</span>
        <strong>{fmt(total)}</strong>
      </li>
    </ul>
  )
}

/* Two lines (collected, invoiced) on one LKR axis, with a crosshair that snaps to the nearest day/week */
function TrendChart({ data, setTip }) {
  const wrapRef = useRef(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState(null)

  useEffect(() => {
    const el = wrapRef.current
    const measure = () => setWidth(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const peak = Math.max(0, ...data.map((b) => Math.max(b.collected, b.invoiced)))
  if (!peak)
    return (
      <div className="chart-wrap" ref={wrapRef}>
        <div className="chart-empty">No billing in this period.</div>
      </div>
    )

  const W = Math.max(320, width - 40)
  const H = 300
  const m = { t: 12, r: 12, b: 26, l: 44 }
  const pw = W - m.l - m.r
  const ph = H - m.t - m.b
  const max = niceMax(peak)
  const n = data.length
  const x = (i) => m.l + (n === 1 ? pw / 2 : (i / (n - 1)) * pw)
  const y = (v) => m.t + ph - (v / max) * ph
  const every = Math.ceil(n / 8)
  const path = (k) => data.map((b, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(b[k]).toFixed(1)}`).join('')
  const area = `${path('collected')}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`

  const onMove = (e) => {
    const svg = e.currentTarget.querySelector('svg')
    if (!svg) return
    const box = svg.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    const i = n === 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round(((px - m.l) / pw) * (n - 1))))
    const b = data[i]
    setHover(i)
    setTip({
      left: box.left + (x(i) / W) * box.width,
      top: box.top + 20,
      content: (
        <>
          <div className="t-label">{b.full}</div>
          {SERIES.map((s) => (
            <div key={s.key} className="t-row">
              <span>
                <i style={{ background: s.color }} />
                {s.label}
              </span>
              <strong>{lkr(b[s.key], true)}</strong>
            </div>
          ))}
        </>
      ),
    })
  }

  return (
    <div
      className="chart-wrap"
      ref={wrapRef}
      onMouseMove={onMove}
      onMouseLeave={() => {
        setHover(null)
        setTip(null)
      }}
    >
      {width > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Revenue trend: collected and invoiced">
          <g className="grid">
            {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
              <g key={f}>
                <line className={i === 0 ? 'base' : ''} x1={m.l} x2={W - m.r} y1={y(max * f)} y2={y(max * f)} />
                <text x={m.l - 8} y={y(max * f) + 4} textAnchor="end">
                  {shortLkr(max * f)}
                </text>
              </g>
            ))}
          </g>
          {data.map((b, i) =>
            i % every === 0 ? (
              <text key={b.key} x={x(i)} y={H - 8} textAnchor="middle">
                {b.label}
              </text>
            ) : null,
          )}
          <path className="area" d={area} />
          <path className="line invoiced" d={path('invoiced')} />
          <path className="line collected" d={path('collected')} />
          {hover !== null && data[hover] && (
            <g>
              <line className="crosshair" x1={x(hover)} x2={x(hover)} y1={m.t} y2={m.t + ph} />
              <circle className="dotm invoiced" r="5" cx={x(hover)} cy={y(data[hover].invoiced)} />
              <circle className="dotm collected" r="5" cx={x(hover)} cy={y(data[hover].collected)} />
            </g>
          )}
        </svg>
      )}
    </div>
  )
}

export default function Reports() {
  const load = () => ({
    doctors: loadData('doctors'),
    appointments: loadData('appointments'),
    invoices: loadData('invoices'),
    payments: loadData('payments'),
  })
  const [db, setDb] = useState(load)
  const { doctors, appointments, invoices, payments } = db
  const today = todayISO()

  /* ---------- Filters ---------- */
  const monthStart = `${today.slice(0, 8)}01`
  const lastMonthEnd = addDays(monthStart, -1)
  const PRESETS = [
    { key: '7d', label: '7 Days', from: addDays(today, -6), to: today },
    { key: '30d', label: '30 Days', from: addDays(today, -29), to: today },
    { key: 'month', label: 'This Month', from: monthStart, to: today },
    { key: 'lastMonth', label: 'Last Month', from: `${lastMonthEnd.slice(0, 8)}01`, to: lastMonthEnd },
  ]
  const [range, setRange] = useState({ from: PRESETS[1].from, to: today })
  const [doctor, setDoctor] = useState('')
  const [tab, setTab] = useState('doctors')
  const [tip, setTip] = useState(null)

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key && e.key.startsWith('cc_')) setDb(load())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setDates = (fromV, toV) => {
    let from = fromV || range.from
    let to = toV || range.to
    if (to > today) to = today
    if (from > to) [from, to] = [to, from]
    setRange({ from, to })
  }

  const docById = (id) => doctors.find((d) => d.id === id)
  const paid = paidByInvoice(payments)

  /* Data inside the filters */
  const inR = (d) => d >= range.from && d <= range.to
  const byDoc = (x) => !doctor || x.doctorId === doctor
  const inv = invoices.filter((i) => inR(i.date) && byDoc(i))
  const invDoc = new Map(invoices.map((i) => [i.id, i.doctorId]))
  const pay = payments.filter((p) => inR(p.date) && (!doctor || invDoc.get(p.invoiceId) === doctor))
  const appts = appointments.filter((a) => inR(a.date) && byDoc(a))

  /* ---------- Summary ---------- */
  const billed = sum(inv, (i) => i.total)
  const unpaid = sum(inv, (i) => balanceDue(i, paid[i.id]))
  const summary = [
    ['Collected', lkr(sum(pay), true), plural(pay.length, 'payment')],
    ['Invoiced', lkr(billed, true), plural(inv.length, 'invoice')],
    ['Still Unpaid', lkr(unpaid, true), billed ? `${((unpaid / billed) * 100).toFixed(1)}% of invoiced` : '—'],
    ['Appointments', appts.length, `${appts.filter((a) => a.status === 'Completed').length} completed`],
    ['Average Invoice', lkr(inv.length ? billed / inv.length : 0, true), inv.length ? 'per visit' : 'No invoices'],
  ]

  /* ---------- Trend ---------- */
  const weekly = daysBetween(range.from, range.to) + 1 > 31
  const trend = []
  for (let d = range.from; d <= range.to; d = addDays(d, weekly ? 7 : 1)) {
    const end = weekly ? (addDays(d, 6) > range.to ? range.to : addDays(d, 6)) : d
    const inB = (x) => x.date >= d && x.date <= end
    trend.push({
      key: d,
      label: shortDate(d),
      full: weekly
        ? `${shortDate(d)} – ${formatDate(end)}`
        : new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
      collected: sum(pay.filter(inB)),
      invoiced: sum(inv.filter(inB), (i) => i.total),
    })
  }

  /* ---------- Specialization + invoice status ---------- */
  const specMap = {}
  inv.forEach((i) => {
    const d = docById(i.doctorId)
    const s = d ? d.specialization : 'Other'
    specMap[s] = (specMap[s] || 0) + i.total
  })
  let specRows = Object.entries(specMap)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
  if (specRows.length > 6) {
    // fold the small ones into "Other"
    const rest = specRows.slice(5)
    specRows = [...specRows.slice(0, 5), { label: `Other (${rest.length})`, value: sum(rest, (r) => r.value) }]
  }
  const statusRows = INVOICE_STATUSES.map((s) => ({
    label: s,
    value: inv.filter((i) => invoiceStatus(i, paid[i.id]) === s).length,
    dot: INVOICE_STATUS[s].color,
    bar: INVOICE_STATUS[s].color,
  }))

  /* ---------- Busy hours ---------- */
  const heatList = appts.filter((a) => a.status !== 'Cancelled')
  const heatDays = DAYS.filter((d) => d !== 'sun' || heatList.some((a) => dayKey(a.date) === 'sun'))
  const cells = heatDays.map((d) =>
    HOURS.map((h) => heatList.filter((a) => dayKey(a.date) === d && Math.floor(toMinutes(a.time) / 60) === h).length),
  )
  const heatMax = Math.max(0, ...cells.flat())
  const heatColor = (v) =>
    v ? RAMP[Math.min(RAMP.length - 1, Math.floor(((v - 1) / Math.max(1, heatMax)) * RAMP.length))] : EMPTY
  const best = { v: 0 }
  heatDays.forEach((d, r) =>
    HOURS.forEach((h, c) => {
      if (cells[r][c] > best.v) Object.assign(best, { v: cells[r][c], d, h })
    }),
  )

  /* ---------- Report tables ---------- */
  // Each column: label, v (value for totals/CSV), show (screen, optional), csv (optional), num, money, total
  let report
  if (tab === 'doctors') {
    const rows = doctors
      .filter((d) => !doctor || d.id === doctor)
      .map((d) => {
        const di = inv.filter((i) => i.doctorId === d.id)
        const da = appts.filter((a) => a.doctorId === d.id)
        const b = sum(di, (i) => i.total)
        const collected = sum(di, (i) => Math.min(i.total, paid[i.id] || 0))
        return {
          key: d.id,
          d,
          appts: da.length,
          completed: da.filter((a) => a.status === 'Completed').length,
          invoices: di.length,
          billed: b,
          collected,
          unpaid: b - collected,
        }
      })
      .filter((r) => r.appts || r.invoices)
      .sort((a, b) => b.billed - a.billed)
    report = {
      title: 'Revenue and visits per doctor (paid amounts are payments made on these invoices)',
      cols: [
        { label: 'Doctor', v: (r) => docName(r.d), show: (r) => <strong>{docName(r.d)}</strong> },
        { label: 'Specialization', v: (r) => r.d.specialization },
        { label: 'Appts', num: true, v: (r) => r.appts, total: true },
        { label: 'Completed', num: true, v: (r) => r.completed, total: true },
        { label: 'Invoices', num: true, v: (r) => r.invoices, total: true },
        { label: 'Billed', num: true, money: true, v: (r) => r.billed, total: true },
        { label: 'Paid', num: true, money: true, v: (r) => r.collected, total: true },
        { label: 'Unpaid', num: true, money: true, v: (r) => r.unpaid, total: true },
      ],
      rows,
    }
  } else if (tab === 'daily') {
    const rows = []
    for (let d = range.to; d >= range.from; d = addDays(d, -1)) {
      const da = appts.filter((a) => a.date === d)
      const di = inv.filter((i) => i.date === d)
      const dp = pay.filter((p) => p.date === d)
      if (!da.length && !di.length && !dp.length) continue
      rows.push({
        key: d,
        d,
        appts: da.length,
        completed: da.filter((a) => a.status === 'Completed').length,
        noShow: da.filter((a) => a.status === 'No Show').length,
        invoices: di.length,
        billed: sum(di, (i) => i.total),
        collected: sum(dp),
      })
    }
    report = {
      title: 'One row per day with activity, newest first',
      cols: [
        {
          label: 'Date',
          v: (r) => r.d,
          show: (r) => (
            <strong>
              {new Date(`${r.d}T00:00:00`).toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </strong>
          ),
        },
        { label: 'Appts', num: true, v: (r) => r.appts, total: true },
        { label: 'Completed', num: true, v: (r) => r.completed, total: true },
        { label: 'No-show', num: true, v: (r) => r.noShow, total: true },
        { label: 'Invoices', num: true, v: (r) => r.invoices, total: true },
        { label: 'Billed', num: true, money: true, v: (r) => r.billed, total: true },
        { label: 'Collected', num: true, money: true, v: (r) => r.collected, total: true },
      ],
      rows,
    }
  } else {
    const rows = inv
      .map((i) => ({ key: i.id, i, paid: paid[i.id] || 0, st: invoiceStatus(i, paid[i.id]) }))
      .filter((r) => r.st !== 'Paid')
      .sort((a, b) => a.i.dueDate.localeCompare(b.i.dueDate))
    report = {
      title: 'Invoices from this period that are not fully paid, oldest due date first',
      cols: [
        {
          label: 'Invoice',
          v: (r) => r.i.id,
          show: (r) => <Link to={`/admin/billing/invoices/${encodeURIComponent(r.i.id)}`}>{r.i.id}</Link>,
        },
        { label: 'Patient', v: (r) => r.i.patientName },
        { label: 'Doctor', v: (r) => docName(docById(r.i.doctorId)) },
        { label: 'Issued', v: (r) => r.i.date, show: (r) => formatDate(r.i.date) },
        { label: 'Due', v: (r) => r.i.dueDate, show: (r) => formatDate(r.i.dueDate) },
        { label: 'Total', num: true, money: true, v: (r) => r.i.total, total: true },
        { label: 'Balance', num: true, money: true, v: (r) => balanceDue(r.i, r.paid), total: true },
        { label: 'Status', v: (r) => r.st, show: (r) => <InvoiceStatusBadge status={r.st} /> },
      ],
      rows,
    }
  }
  const cellView = (c, r) => (c.show ? c.show(r) : c.money ? shortMoney(c.v(r)) : c.v(r))

  const columns = report.cols.map((c) => ({
    key: c.label,
    label: c.label.toUpperCase(),
    align: c.num ? 'right' : 'left',
    render: (r) => cellView(c, r),
  }))
  const footValue = (c, i) => {
    if (i === 0) return 'Total'
    if (!c.total) return ''
    const total = sum(report.rows, c.v)
    return c.money ? shortMoney(total) : total
  }

  const exportCsv = () => {
    const { cols, rows } = report
    if (!rows.length) {
      showToast('Nothing to export for this range', 'error')
      return
    }
    downloadCsv(`report-${tab}-${range.from}-to-${range.to}.csv`, [
      [
        `CuraClinic report: ${TABS.find((t) => t.key === tab).label}`,
        `${range.from} to ${range.to}`,
        doctor ? docName(docById(doctor)) : 'All doctors',
      ],
      [],
      cols.map((c) => c.label + (c.money ? ' (LKR)' : '')),
      ...rows.map((r) => cols.map((c) => c.v(r))),
      cols.map((c, i) => (i === 0 ? 'Total' : c.total ? sum(rows, c.v) : '')),
    ])
    showToast(`Exported ${plural(rows.length, 'row')}`, 'success')
  }

  const hourLabel = (h) => formatTime(fromMinutes(h * 60)).replace(':00', '')

  return (
    <ClinicPage
      scope="page-reports print-area"
      crumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Reports & Analytics' }]}
      title="Charts & Reports"
      subtitle={`${formatDate(range.from)} – ${formatDate(range.to)} · ${plural(daysBetween(range.from, range.to) + 1, 'day')} · ${doctor ? docName(docById(doctor)) : 'All doctors'}`}
      actions={
        <div className="header-actions no-print">
          <Button variant="secondary" icon={<Icon name="fileText" />} onClick={() => window.print()}>
            Print
          </Button>
          <Button icon={<Icon name="download" />} onClick={exportCsv}>
            Export CSV
          </Button>
        </div>
      }
    >
      {/* Filters: one row above every chart */}
      <section className="card filter-bar no-print">
        <div className="seg" role="tablist" aria-label="Date range">
          {PRESETS.map((p) => {
            const on = p.from === range.from && p.to === range.to
            return (
              <button
                type="button"
                key={p.key}
                role="tab"
                aria-selected={on}
                className={on ? 'active' : ''}
                onClick={() => setRange({ from: p.from, to: p.to })}
              >
                {p.label}
              </button>
            )
          })}
        </div>
        <div className="date-range">
          <span>From</span>
          <DatePicker
            id="from"
            aria-label="From date"
            max={today}
            value={range.from}
            onChange={(value) => setDates(value, null)}
          />
          <span>To</span>
          <DatePicker
            id="to"
            aria-label="To date"
            max={today}
            value={range.to}
            onChange={(value) => setDates(null, value)}
          />
        </div>
        <Select
          aria-label="Doctor"
          value={doctor}
          onChange={(value) => setDoctor(value)}
          placeholder="All doctors"
          options={doctors.map((d) => ({
            value: d.id,
            label: docName(d),
          }))}
        />
      </section>

      {/* Summary strip */}
      <section className="summary">
        {summary.map(([l, v, n]) => (
          <div key={l} className="sum-item">
            <div className="sum-label">{l}</div>
            <div className="sum-value">{v}</div>
            <div className="sum-note">{n}</div>
          </div>
        ))}
      </section>

      {/* Trend + specialization */}
      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="chart" />
            </div>
            <div className="flex-1">
              <h2 className="card-title">Revenue Trend</h2>
              <p className="card-sub">
                {weekly ? 'Per week' : 'Per day'} · {formatDate(range.from)} – {formatDate(range.to)}
              </p>
            </div>
            <div className="legend">
              {SERIES.map((s) => (
                <span key={s.key}>
                  <i className={s.dash ? 'dash' : ''} style={{ borderColor: s.color }} />
                  {s.label}
                </span>
              ))}
            </div>
          </div>
          <TrendChart data={trend} setTip={setTip} />
        </section>

        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="tag" />
            </div>
            <div>
              <h2 className="card-title">Billed by Specialization</h2>
              <p className="card-sub">{plural(Object.keys(specMap).length, 'specialization')} · amount invoiced</p>
            </div>
          </div>
          <HBars rows={specRows} total={billed} totalLabel="Total invoiced" fmt={shortMoney} />
        </section>
      </div>

      {/* Busy hours + invoice status */}
      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="clock" />
            </div>
            <div className="flex-1">
              <h2 className="card-title">Busy Hours</h2>
              <p className="card-sub">
                {heatList.length
                  ? `${plural(heatList.length, 'appointment')} · busiest: ${DAY_NAMES[best.d]} ${formatTime(fromMinutes(best.h * 60))}`
                  : 'No appointments in this period'}
              </p>
            </div>
            <div className="heat-scale">
              Fewer{' '}
              <span className="sw">
                {[EMPTY, ...RAMP].map((c) => (
                  <span key={c} style={{ background: c }} />
                ))}
              </span>{' '}
              More
            </div>
          </div>
          <div className="heat-wrap" onMouseLeave={() => setTip(null)}>
            <div className="heat" style={{ gridTemplateColumns: `44px repeat(${HOURS.length}, minmax(28px, 1fr))` }}>
              {heatDays.map((d, r) => [
                <div key={`${d}-label`} className="h-row">
                  {DAY_NAMES[d].slice(0, 3)}
                </div>,
                ...HOURS.map((h, c) => (
                  <div
                    key={`${d}-${h}`}
                    className="cell"
                    style={{ background: heatColor(cells[r][c]) }}
                    onMouseEnter={(e) => {
                      const box = e.currentTarget.getBoundingClientRect()
                      setTip({
                        left: box.left + box.width / 2,
                        top: box.top,
                        content: (
                          <>
                            <div className="t-label">
                              {DAY_NAMES[d]}, {formatTime(fromMinutes(h * 60))} –{' '}
                              {formatTime(fromMinutes((h + 1) * 60))}
                            </div>
                            <strong>{plural(cells[r][c], 'appointment')}</strong>
                          </>
                        ),
                      })
                    }}
                  />
                )),
              ])}
              <div />
              {HOURS.map((h) => (
                <div key={h} className="h-col">
                  {hourLabel(h)}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="receipt" />
            </div>
            <div>
              <h2 className="card-title">Invoice Status</h2>
              <p className="card-sub">{plural(inv.length, 'invoice')} issued in this period</p>
            </div>
          </div>
          <HBars rows={statusRows} total={inv.length} totalLabel="Total invoices" />
        </section>
      </div>

      {/* Report tables */}
      <section className="card">
        <div className="card-head">
          <div className="card-head-icon">
            <Icon name="fileText" />
          </div>
          <div className="flex-1">
            <h2 className="card-title">Detailed Report</h2>
            <p className="card-sub">
              {plural(report.rows.length, 'row')} · {report.title}
            </p>
          </div>
          <div className="seg sm no-print" role="tablist" aria-label="Report">
            {TABS.map((t) => (
              <button
                type="button"
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                className={tab === t.key ? 'active' : ''}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="table-wrap report-scroll">
          {report.rows.length ? (
            <table className="report-table">
              <TableHeader columns={columns} />
              <tbody>
                {report.rows.map((r) => (
                  <TableRow key={r.key} row={r} columns={columns} />
                ))}
              </tbody>
              <tfoot>
                <tr>
                  {report.cols.map((c, i) => (
                    <TableCell key={c.label} align={c.num ? 'right' : 'left'}>
                      {footValue(c, i)}
                    </TableCell>
                  ))}
                </tr>
              </tfoot>
            </table>
          ) : (
            <EmptyState
              variant="no-results"
              title="Nothing to show"
              description="Try a longer date range or another doctor."
            />
          )}
        </div>
      </section>

      {tip && (
        <div className="chart-tip" style={{ left: tip.left, top: tip.top }}>
          {tip.content}
        </div>
      )}
    </ClinicPage>
  )
}
