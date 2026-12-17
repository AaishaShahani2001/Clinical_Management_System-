/* Admin Dashboard KPI Cards & Activity Summary — Oshani
   Clinic-wide numbers for the chosen period (Today / 7 days / 30 days),
   worked out from the same demo data the other modules save in localStorage. */

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Table from '../../../components/common/Table.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import { APPT_STATUS, apptHistory } from '../../../features/other-modules/appointmentStatus.js'
import { PAYMENT_METHODS, invoiceStatus, lkr, paidByInvoice } from '../../../features/other-modules/billing.js'
import {
  APPOINTMENT_STATUSES,
  CLINIC,
  DOCTOR_BADGE,
  loadData,
  resetDemoData,
} from '../../../features/other-modules/clinicData.js'
import useAuth from '../../../hooks/useAuth.js'
import {
  addDays,
  downloadCsv,
  formatDate,
  formatTime,
  fromMinutes,
  initials,
  nowMin,
  plural,
  todayISO,
  toMinutes,
} from '../../../utils/format.js'
import { showToast, sprint2 } from '../../../utils/showToast.jsx'
import './Dashboard.css'

const PERIODS = [
  { key: 'today', label: 'Today', days: 1, prevLabel: 'yesterday' },
  { key: '7d', label: '7 Days', days: 7, prevLabel: 'previous 7 days' },
  { key: '30d', label: '30 Days', days: 30, prevLabel: 'previous 30 days' },
]
const FEED_TABS = [
  { key: 'all', label: 'All' },
  { key: 'appointments', label: 'Appointments' },
  { key: 'billing', label: 'Billing' },
]

const sum = (list, f = (x) => x.amount) => list.reduce((s, x) => s + (f(x) || 0), 0)
const pct = (a, b) => (b ? (a / b) * 100 : 0)
const docName = (d) => (d ? `${d.title} ${d.fullName}` : 'Removed doctor')
const inRange = (d, a, b) => d >= a && d <= b

function loadAll() {
  return {
    doctors: loadData('doctors'),
    appointments: loadData('appointments'),
    invoices: loadData('invoices'),
    payments: loadData('payments'),
  }
}

function makeRange(periodKey, today) {
  const p = PERIODS.find((x) => x.key === periodKey)
  const from = addDays(today, -(p.days - 1))
  return { ...p, from, to: today, prevFrom: addDays(from, -p.days), prevTo: addDays(from, -1) }
}

/* Change vs the previous period. higherIsGood = false flips the colours. Returns null when there is nothing to compare. */
function trend(cur, prev, higherIsGood = true) {
  if (prev === null) return null
  if (!prev && !cur) return { cls: 'flat', text: '0%' }
  if (!prev) return { cls: 'up', text: 'New' }
  const change = ((cur - prev) / prev) * 100
  if (Math.abs(change) < 0.5) return { cls: 'flat', text: '0%' }
  const good = change > 0 === higherIsGood
  return { cls: good ? 'up' : 'down', text: `${change > 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(1)}%` }
}

function KpiCard({ cls, icon, label, value, suffix, trend: tr, note, meter }) {
  return (
    <div className="card kpi">
      <div className="kpi-top">
        <div className="kpi-label">{label}</div>
        <div className={`kpi-icon ${cls}`}>
          <Icon name={icon} size={18} />
        </div>
      </div>
      <div className="kpi-value">
        {value}
        {suffix && <span className="kpi-suffix">{suffix}</span>}
      </div>
      <div className="kpi-note">
        {tr && (
          <span className={`trend ${tr.cls}`} title="Change vs previous period">
            {tr.text}
          </span>
        )}
        <span>{note}</span>
      </div>
      {meter && (
        <div className={`kpi-meter ${meter.warn ? 'warn' : ''}`} role="img" aria-label={`${meter.value.toFixed(0)}%`}>
          <span style={{ width: `${Math.min(100, meter.value)}%` }} />
        </div>
      )}
    </div>
  )
}

function HBars({ rows, total, totalLabel, fmt = (v) => v }) {
  if (!total)
    return (
      <ul className="hbars">
        <li className="hbar-empty">Nothing in this period.</li>
      </ul>
    )
  const max = Math.max(0, ...rows.map((x) => x.value))
  return (
    <ul className="hbars">
      {rows.map((x) => (
        <li key={x.label}>
          <div className="hbar-top">
            <span className="hbar-label">
              {x.dot && <span className="dot" style={{ background: x.dot }} />}
              {x.label}
            </span>
            <span className="hbar-value">
              {fmt(x.value)}
              <em>{pct(x.value, total).toFixed(0)}%</em>
            </span>
          </div>
          <div className="hbar-track" role="img" aria-label={`${x.label}: ${pct(x.value, total).toFixed(0)}%`}>
            <span className={x.value ? '' : 'zero'} style={{ width: `${max ? (x.value / max) * 100 : 0}%` }} />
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

/* ---------- Revenue chart (one series: payments received) ---------- */
function buckets(r, pay, today) {
  if (r.key === 'today') {
    // Hourly, 8 AM – 7 PM
    const out = []
    for (let h = 8; h <= 19; h++) {
      const ps = pay.filter(
        (p) =>
          Math.floor(toMinutes(p.time) / 60) === h ||
          (h === 8 && toMinutes(p.time) < 8 * 60) ||
          (h === 19 && toMinutes(p.time) >= 20 * 60),
      )
      out.push({
        label: formatTime(fromMinutes(h * 60)).replace(':00', ''),
        full: `${formatTime(fromMinutes(h * 60))} – ${formatTime(fromMinutes((h + 1) * 60))}`,
        value: sum(ps),
        count: ps.length,
        current: h === Math.floor(nowMin() / 60),
      })
    }
    return out
  }
  const out = []
  for (let d = r.from; d <= r.to; d = addDays(d, 1)) {
    const ps = pay.filter((p) => p.date === d)
    const dt = new Date(`${d}T00:00:00`)
    out.push({
      label: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      full: dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
      value: sum(ps),
      count: ps.length,
      current: d === today,
    })
  }
  return out
}
function niceMax(v) {
  if (v <= 0) return 1000
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}
const shortLkr = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : `${n}`)
/* Bar with only the top corners rounded, anchored to the baseline */
function barPath(x, y, w, h, rad) {
  const k = Math.min(rad, w / 2, h)
  return `M${x},${y + h}V${y + k}Q${x},${y} ${x + k},${y}H${x + w - k}Q${x + w},${y} ${x + w},${y + k}V${y + h}Z`
}

function RevenueChart({ data, total }) {
  const wrapRef = useRef(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState(null) // { i, left, top }

  // Redraw at the card's width
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return undefined
    const measure = () => setWidth(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  if (!total)
    return (
      <div className="chart-wrap" ref={wrapRef}>
        <div className="chart-empty">No payments received in this period.</div>
      </div>
    )

  const W = Math.max(320, width - 40)
  const H = 280
  const m = { t: 10, r: 4, b: 26, l: 44 }
  const pw = W - m.l - m.r
  const ph = H - m.t - m.b
  const max = niceMax(Math.max(...data.map((b) => b.value)))
  const y = (v) => m.t + ph - (v / max) * ph
  const band = pw / data.length
  const bw = Math.max(2, Math.min(40, band - Math.max(2, band * 0.3)))
  const every = Math.ceil(data.length / 10)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f)

  const onMove = (i) => (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setHover({ i, left: rect.left + rect.width / 2, top: Math.max(rect.top + 40, e.clientY - 6) })
  }
  const tip = hover && data[hover.i]

  return (
    <div className="chart-wrap" ref={wrapRef} onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Revenue collected: ${lkr(total, true)}`}>
          <g className="gridlines">
            {ticks.map((t, i) => (
              <g key={t}>
                <line className={i === 0 ? 'base' : ''} x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} />
                <text x={m.l - 8} y={y(t) + 4} textAnchor="end">
                  {shortLkr(t)}
                </text>
              </g>
            ))}
          </g>
          {data.map((b, i) => {
            const x0 = m.l + i * band
            const bh = (b.value / max) * ph
            return (
              <g key={b.full} className={`col ${hover?.i === i ? 'hover' : ''}`}>
                <rect className="hit" x={x0} y={m.t} width={band} height={ph} onMouseMove={onMove(i)} />
                {bh > 0 && (
                  <path
                    className={`bar ${b.current ? 'today' : ''}`}
                    d={barPath(x0 + (band - bw) / 2, y(b.value), bw, bh, 4)}
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                {i % every === 0 && (
                  <text x={x0 + band / 2} y={H - 8} textAnchor="middle">
                    {b.label}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      )}
      {tip && (
        <div className="chart-tip" style={{ left: hover.left, top: hover.top }}>
          <div className="t-label">{tip.full}</div>
          <strong>{lkr(tip.value)}</strong>
          <div className="t-label">{plural(tip.count, 'payment')}</div>
        </div>
      )}
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(loadAll)
  const [period, setPeriod] = useState(() => {
    const saved = localStorage.getItem('cc_admin_period')
    return PERIODS.some((p) => p.key === saved) ? saved : '7d'
  })
  const [feedTab, setFeedTab] = useState('all')

  // Keep in step with changes made on other pages (another tab)
  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || !e.key.startsWith('cc_') || e.key === 'cc_admin_period') return
      setData(loadAll())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const choosePeriod = (key) => {
    setPeriod(key)
    localStorage.setItem('cc_admin_period', key)
  }

  const { doctors, appointments, invoices, payments } = data
  const today = todayISO()
  const r = makeRange(period, today)
  const periodText = r.key === 'today' ? 'today' : `last ${r.days} days`
  const docById = (id) => doctors.find((d) => d.id === id)

  /* ---------- KPIs ---------- */
  // Earliest date with appointment / billing data: no trend when the previous period is before it
  const firstAppt = appointments.reduce((mn, a) => (a.date < mn ? a.date : mn), today)
  const firstBill = invoices.reduce((mn, i) => (i.date < mn ? i.date : mn), today)
  const vs = `vs ${r.prevLabel}`
  const billPrevOk = r.prevFrom >= firstBill
  const apptPrevOk = r.prevFrom >= firstAppt

  const pay = payments.filter((p) => inRange(p.date, r.from, r.to))
  const payPrev = payments.filter((p) => inRange(p.date, r.prevFrom, r.prevTo))
  const inv = invoices.filter((i) => inRange(i.date, r.from, r.to))
  const invPrev = invoices.filter((i) => inRange(i.date, r.prevFrom, r.prevTo))
  const appts = appointments.filter((a) => inRange(a.date, r.from, r.to))
  const apptsPrev = appointments.filter((a) => inRange(a.date, r.prevFrom, r.prevTo))

  // Outstanding = every unpaid balance, whatever the period
  const paid = paidByInvoice(payments)
  const open = invoices
    .map((i) => ({ i, bal: Math.max(0, i.total - (paid[i.id] || 0)), st: invoiceStatus(i, paid[i.id]) }))
    .filter((x) => x.bal > 0)
  const overdue = open.filter((x) => x.st === 'Overdue')

  const completed = appts.filter((a) => a.status === 'Completed')
  const noShow = appts.filter((a) => a.status === 'No Show')
  const cancelled = appts.filter((a) => a.status === 'Cancelled')
  const closed = completed.length + noShow.length + cancelled.length // appointments that have an outcome
  const completion = pct(completed.length, closed)
  const noShowRate = pct(noShow.length, completed.length + noShow.length)
  const patients = new Set(completed.map((a) => a.patientId)).size
  const patientsPrev = new Set(apptsPrev.filter((a) => a.status === 'Completed').map((a) => a.patientId)).size
  const active = doctors.filter((d) => d.status === 'Active').length
  const onLeave = doctors.filter((d) => d.status === 'On Leave').length

  const kpis1 = [
    {
      cls: 'green',
      icon: 'checkCircle',
      label: 'Revenue Collected',
      value: lkr(sum(pay), true),
      trend: trend(sum(pay), billPrevOk ? sum(payPrev) : null),
      note: billPrevOk ? vs : plural(pay.length, 'payment'),
    },
    {
      cls: 'blue',
      icon: 'fileText',
      label: 'Amount Invoiced',
      value: lkr(
        sum(inv, (i) => i.total),
        true,
      ),
      trend: trend(
        sum(inv, (i) => i.total),
        billPrevOk ? sum(invPrev, (i) => i.total) : null,
      ),
      note: plural(inv.length, 'invoice'),
    },
    {
      cls: 'violet',
      icon: 'calendar',
      label: 'Appointments',
      value: appts.length,
      trend: trend(appts.length, apptPrevOk ? apptsPrev.length : null),
      note: `${completed.length} completed`,
    },
    {
      cls: 'red',
      icon: 'alert',
      label: 'Outstanding Balance',
      value: lkr(
        sum(open, (x) => x.bal),
        true,
      ),
      note: `${plural(overdue.length, 'overdue invoice')} · ${lkr(
        sum(overdue, (x) => x.bal),
        true,
      )}`,
    },
  ]
  const kpis2 = [
    {
      cls: 'cyan',
      icon: 'users',
      label: 'Patients Seen',
      value: patients,
      trend: trend(patients, apptPrevOk ? patientsPrev : null),
      note: apptPrevOk ? vs : 'unique patients',
    },
    {
      cls: 'blue',
      icon: 'stethoscope',
      label: 'Active Doctors',
      value: active,
      suffix: ` / ${doctors.length}`,
      note: onLeave ? `${onLeave} on leave` : 'None on leave',
      meter: { value: pct(active, doctors.length) },
    },
    {
      cls: 'green',
      icon: 'trophy',
      label: 'Completion Rate',
      value: closed ? `${completion.toFixed(1)}%` : '—',
      note: `${completed.length} of ${plural(closed, 'finished visit')}`,
      meter: closed ? { value: completion } : null,
    },
    {
      cls: 'amber',
      icon: 'calendarOff',
      label: 'No-show Rate',
      value: completed.length + noShow.length ? `${noShowRate.toFixed(1)}%` : '—',
      note: `${plural(noShow.length, 'no-show')} · ${cancelled.length} cancelled`,
      meter: completed.length + noShow.length ? { value: noShowRate, warn: true } : null,
    },
  ]

  /* ---------- Chart ---------- */
  const chartData = buckets(r, pay, today)
  const chartTotal = sum(chartData, (b) => b.value)

  /* ---------- Doctor performance ---------- */
  const docRows = doctors
    .map((d) => {
      const a = appts.filter((x) => x.doctorId === d.id)
      return {
        d,
        appts: a.length,
        completed: a.filter((x) => x.status === 'Completed').length,
        noShow: a.filter((x) => x.status === 'No Show').length,
        billed: sum(
          inv.filter((i) => i.doctorId === d.id),
          (i) => i.total,
        ),
      }
    })
    .sort((a, b) => b.billed - a.billed || b.appts - a.appts)

  /* ---------- Recent activity ---------- */
  const when = (stamp) => {
    const [d, t] = stamp.split('T')
    const day = d === today ? 'Today' : d === addDays(today, -1) ? 'Yesterday' : formatDate(d)
    return `${day}, ${formatTime(t)}`
  }
  const apptLink = (a) => <Link to={`/admin/appointments/${encodeURIComponent(a.id)}`}>{a.id}</Link>
  const invLink = (id) => (
    <button type="button" onClick={sprint2}>
      {id}
    </button>
  )
  const events = []
  appointments.forEach((a) => {
    const d = docById(a.doctorId)
    if (a.createdAt) {
      events.push({
        key: `b-${a.id}`,
        kind: 'appointments',
        cls: 'booking',
        icon: 'calendarPlus',
        at: a.createdAt,
        title: (
          <>
            New booking {apptLink(a)} for {a.patientName}
          </>
        ),
        meta: `${docName(d)} · ${formatDate(a.date)}, ${formatTime(a.time)}`,
      })
    }
    if (a.status === 'Cancelled') {
      const h = apptHistory(a)
      events.push({
        key: `c-${a.id}`,
        kind: 'appointments',
        cls: 'cancel',
        icon: 'calendarOff',
        at: h[h.length - 1].at,
        title: <>Appointment {apptLink(a)} cancelled</>,
        meta: `${a.patientName} · ${a.cancelReason || 'No reason given'}`,
      })
    }
  })
  invoices.forEach((i) => {
    events.push({
      key: `i-${i.id}`,
      kind: 'billing',
      cls: 'invoice',
      icon: 'fileText',
      at: `${i.date}T${i.time}`,
      title: (
        <>
          Invoice {invLink(i.id)} created for {i.patientName}
        </>
      ),
      meta: `By ${i.createdBy || 'staff'}${i.walkIn ? ' · Walk-in' : ''}`,
      amount: lkr(i.total, true),
    })
  })
  payments.forEach((p) => {
    const i = invoices.find((x) => x.id === p.invoiceId)
    events.push({
      key: `p-${p.id}`,
      kind: 'billing',
      cls: 'payment',
      icon: 'checkCircle',
      at: `${p.date}T${p.time}`,
      title: <>Payment received for {invLink(p.invoiceId)}</>,
      meta: `${i ? `${i.patientName} · ` : ''}${p.method} · by ${p.receivedBy || 'staff'}`,
      amount: lkr(p.amount, true),
    })
  })
  // Only things that have already happened, newest first, in this period
  const nowStr = `${today}T${fromMinutes(nowMin())}`
  const feed = events
    .filter((e) => e.at <= nowStr && e.at.slice(0, 10) >= r.from && (feedTab === 'all' || e.kind === feedTab))
    .sort((a, b) => b.at.localeCompare(a.at))

  /* ---------- Needs attention ---------- */
  const overdueInv = invoices.filter((i) => invoiceStatus(i, paid[i.id]) === 'Overdue')
  const overdueAmt = sum(overdueInv, (i) => i.total - (paid[i.id] || 0))
  const billedIds = new Set(invoices.map((i) => i.appointmentId).filter(Boolean))
  const toBill = appointments.filter((a) => a.status === 'Completed' && !billedIds.has(a.id))
  const waiting = appointments.filter((a) => a.date === today && a.status === 'Checked In')
  const tomorrow = addDays(today, 1)
  const unconfirmed = appointments.filter((a) => a.date === tomorrow && a.status === 'Scheduled')
  const leaveDocs = doctors.filter((d) => d.status === 'On Leave')
  const attention = [
    {
      cls: 'red',
      icon: 'alert',
      n: overdueInv.length,
      title: 'Overdue invoices',
      sub: overdueInv.length ? `${lkr(overdueAmt, true)} past the due date` : 'Every invoice is within its terms',
    },
    {
      cls: 'amber',
      icon: 'receipt',
      n: toBill.length,
      title: 'Visits waiting to be billed',
      sub: toBill.length ? 'Completed visits with no invoice' : 'All completed visits are billed',
    },
    {
      cls: 'violet',
      icon: 'users',
      n: waiting.length,
      title: 'Patients checked in',
      sub: waiting.length ? 'Waiting to see a doctor now' : 'Nobody waiting right now',
      to: '/admin/appointments',
    },
    {
      cls: 'blue',
      icon: 'calendarClock',
      n: unconfirmed.length,
      title: 'Tomorrow, not confirmed',
      sub: unconfirmed.length ? `Call to confirm for ${formatDate(tomorrow)}` : 'All of tomorrow is confirmed',
      to: '/admin/appointments',
    },
    {
      cls: 'green',
      icon: 'stethoscope',
      n: leaveDocs.length,
      title: 'Doctors on leave',
      sub: leaveDocs.length ? leaveDocs.map(docName).join(', ') : 'Every doctor is available',
      to: '/admin/staff/availability',
    },
  ]

  /* ---------- Export (CSV of the KPIs + doctor table) ---------- */
  const exportCsv = () => {
    const lines = [['CuraClinic admin summary', `${formatDate(r.from)} – ${formatDate(r.to)}`], []]
    ;[...kpis1, ...kpis2].forEach((k) => {
      lines.push([k.label, `${k.value}${k.suffix || ''}`.trim(), `${k.trend ? `${k.trend.text} ` : ''}${k.note}`])
    })
    lines.push([])
    lines.push(['Doctor', 'Specialization', 'Appointments', 'Completed', 'No-show', 'Billed (LKR)', 'Status'])
    docRows.forEach((x) =>
      lines.push([docName(x.d), x.d.specialization, x.appts, x.completed, x.noShow, x.billed, x.d.status]),
    )
    downloadCsv(`admin-summary-${r.key}-${today}.csv`, lines)
    showToast('Summary exported as CSV', 'success')
  }

  const doctorColumns = [
    {
      key: 'doctor',
      label: 'DOCTOR',
      render: (x) => (
        <div className="doc-cell">
          <div className="avatar">{initials(x.d.fullName)}</div>
          <div className="min-w-0">
            <div className="person-name">
              {docName(x.d)} {x.d.status !== 'Active' && <StatusBadge status={DOCTOR_BADGE[x.d.status]} />}
            </div>
            <div className="person-sub">{x.d.specialization}</div>
          </div>
        </div>
      ),
    },
    { key: 'appts', label: 'APPTS', align: 'right' },
    { key: 'completed', label: 'COMPLETED', align: 'right' },
    { key: 'noShow', label: 'NO-SHOW', align: 'right' },
    { key: 'billed', label: 'BILLED', align: 'right', render: (x) => lkr(x.billed, true) },
  ]
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <ClinicPage
      scope="page-admin-dashboard"
      eyebrow={`${greeting}${user?.name ? `, ${user.name}` : ''} · Welcome back`}
      title="Admin Dashboard"
      subtitle={`Clinic performance at a glance · ${CLINIC.branch} · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
      actions={
        <>
          <div className="seg" role="tablist" aria-label="Time period">
            {PERIODS.map((p) => (
              <button
                type="button"
                key={p.key}
                role="tab"
                className={p.key === period ? 'active' : ''}
                aria-selected={p.key === period}
                onClick={() => choosePeriod(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            icon={<Icon name="rotate" />}
            onClick={() => {
              if (resetDemoData()) {
                setData(loadAll())
                showToast('Demo data has been reset')
              }
            }}
          >
            Reset demo data
          </Button>
          <Button variant="secondary" icon={<Icon name="download" />} onClick={exportCsv}>
            Export
          </Button>
        </>
      }
    >
      {/* KPI cards */}
      <section className="kpi-grid">
        {kpis1.map((k) => (
          <KpiCard key={k.label} {...k} />
        ))}
      </section>
      <section className="kpi-grid">
        {kpis2.map((k) => (
          <KpiCard key={k.label} {...k} />
        ))}
      </section>

      {/* Revenue + appointment status */}
      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="chart" />
            </div>
            <div className="flex-1">
              <h2 className="card-title">Revenue Collected</h2>
              <p className="card-sub">
                {r.key === 'today'
                  ? 'Payments received today, by hour'
                  : `Payments received per day · ${formatDate(r.from)} – ${formatDate(r.to)}`}
              </p>
            </div>
            <div className="head-figure">
              <strong>{lkr(chartTotal, true)}</strong>
              <span>
                {r.key === 'today'
                  ? `${plural(pay.length, 'payment')} today`
                  : `avg ${lkr(chartTotal / chartData.length, true)} / day`}
              </span>
            </div>
          </div>
          <RevenueChart data={chartData} total={chartTotal} />
        </section>

        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="calendar" />
            </div>
            <div>
              <h2 className="card-title">Appointment Status</h2>
              <p className="card-sub">
                {plural(appts.length, 'appointment')} · {periodText}
              </p>
            </div>
          </div>
          <HBars
            rows={APPOINTMENT_STATUSES.map((s) => ({
              label: s,
              value: appts.filter((a) => a.status === s).length,
              dot: APPT_STATUS[s].color,
            }))}
            total={appts.length}
            totalLabel="Total appointments"
          />
        </section>
      </div>

      {/* Doctor performance + payment methods */}
      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="stethoscope" />
            </div>
            <div className="flex-1">
              <h2 className="card-title">Doctor Performance</h2>
              <p className="card-sub">Ranked by amount billed · {periodText}</p>
            </div>
            <LinkButton variant="secondary" size="sm" to="/admin/staff">
              All doctors
            </LinkButton>
          </div>
          <Table
            className="flush-table"
            columns={doctorColumns}
            data={docRows}
            rowKey={(x) => x.d.id}
            emptyTitle="No doctors yet"
            emptyDescription="Add a doctor to see their numbers here."
          />
        </section>

        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="receipt" />
            </div>
            <div>
              <h2 className="card-title">Payment Methods</h2>
              <p className="card-sub">
                {plural(pay.length, 'payment')} · {periodText}
              </p>
            </div>
          </div>
          <HBars
            rows={PAYMENT_METHODS.map((mth) => ({ label: mth, value: sum(pay.filter((p) => p.method === mth)) }))}
            total={sum(pay)}
            totalLabel="Total collected"
            fmt={(v) => lkr(v, true)}
          />
        </section>
      </div>

      {/* Activity summary */}
      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="clock" />
            </div>
            <div className="flex-1">
              <h2 className="card-title">Recent Activity</h2>
              <p className="card-sub">
                {plural(feed.length, 'event')} · {periodText} · latest 8 shown
              </p>
            </div>
            <div className="seg sm" role="tablist" aria-label="Activity type">
              {FEED_TABS.map((x) => (
                <button
                  type="button"
                  key={x.key}
                  role="tab"
                  className={x.key === feedTab ? 'active' : ''}
                  aria-selected={x.key === feedTab}
                  onClick={() => setFeedTab(x.key)}
                >
                  {x.label}
                </button>
              ))}
            </div>
          </div>
          <ul className="feed">
            {feed.length ? (
              feed.slice(0, 8).map((e) => (
                <li key={e.key}>
                  <div className={`feed-icon ${e.cls}`}>
                    <Icon name={e.icon} />
                  </div>
                  <div className="feed-body">
                    <div className="feed-title">{e.title}</div>
                    <div className="feed-meta">
                      {e.meta} · {when(e.at)}
                    </div>
                  </div>
                  {e.amount && <div className="feed-amount">{e.amount}</div>}
                </li>
              ))
            ) : (
              <li className="feed-empty">No activity in this period.</li>
            )}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <div className="card-head-icon warn">
              <Icon name="alert" />
            </div>
            <div>
              <h2 className="card-title">Needs Attention</h2>
              <p className="card-sub">Things to follow up today</p>
            </div>
          </div>
          <ul className="attention">
            {attention.map((x) => {
              const inner = (
                <>
                  <div className={`att-icon ${x.cls}`}>
                    <Icon name={x.icon} />
                  </div>
                  <div className="att-text">
                    <div className="att-title">{x.title}</div>
                    <div className="att-sub">{x.sub}</div>
                  </div>
                  <span
                    className={`att-count ${x.n && x.cls === 'red' ? 'red' : x.n && x.cls === 'amber' ? 'amber' : ''}`}
                  >
                    {x.n}
                  </span>
                  <span className="chev">
                    <Icon name="chevronRight" size={16} />
                  </span>
                </>
              )
              return (
                <li key={x.title} className={x.n ? '' : 'done'}>
                  {x.to ? (
                    <Link to={x.to}>{inner}</Link>
                  ) : (
                    <button type="button" onClick={sprint2}>
                      {inner}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </ClinicPage>
  )
}
