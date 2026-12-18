/* Billing & Payments Overview — Oshani
   Optional: ?status=Overdue&range=30 */

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import { Modal } from '../../../components/common/Overlays.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import Table from '../../../components/common/Table.jsx'
import BillingModuleTabs from '../../../components/project-specific/BillingModuleTabs.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import InvoiceStatusBadge from '../../../components/project-specific/InvoiceStatusBadge.jsx'
import KpiCard from '../../../components/project-specific/KpiCard.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import {
  INVOICE_STATUSES,
  PAYMENT_METHODS,
  balanceDue,
  invoiceStatus,
  lkr,
  paidByInvoice,
} from '../../../features/other-modules/billing.js'
import { loadData } from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import useBillingPaths from '../../../hooks/useBillingPaths.js'
import useEscapeKey from '../../../hooks/useEscapeKey.js'
import {
  addDays,
  downloadCsv,
  formatDate,
  formatStamp,
  formatTime,
  initials,
  toISO,
  todayISO,
} from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'

const PAGE_SIZE = 7
const sum = (list, f = (x) => x.amount) => list.reduce((s, x) => s + f(x), 0)
const shortDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const pct = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null)

/* Top of the y-axis: 4 equal, round steps (e.g. 0 · 10k · 20k · 30k · 40k). */
function niceMax(v) {
  if (v <= 0) return 10000
  const quarter = v / 4
  const pow = 10 ** Math.floor(Math.log10(quarter))
  return [1, 2, 2.5, 5, 10].find((m) => m * pow >= quarter) * pow * 4
}
const kLabel = (v) => (v >= 1000 ? `${Math.round(v / 100) / 10}k`.replace('.0k', 'k') : String(v))

/* Bars of payments per day, with a tooltip. Sized to its box. */
function CollectionsChart({ data, rangeDays, total, today }) {
  const boxRef = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [hover, setHover] = useState(null) // { i, left, top }

  useEffect(() => {
    const el = boxRef.current
    const measure = () => setSize({ w: el.clientWidth || 700, h: el.clientHeight || 240 })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const W = size.w || 700
  const H = size.h || 240
  const m = { top: 8, right: 4, bottom: 26, left: 44 }
  const iw = W - m.left - m.right
  const ih = H - m.top - m.bottom
  const max = niceMax(Math.max(...data.map((x) => x.total)))
  const y = (v) => m.top + ih - (v / max) * ih
  const band = iw / data.length
  const gap = Math.max(2, band * (rangeDays === 30 ? 0.3 : 0.4))
  const bw = Math.min(band - gap, 40)
  const labelEvery = rangeDays === 30 ? 5 : rangeDays === 14 ? 2 : 1
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => max * t)

  // Bars: 4px rounded top, flat on the baseline; a 2px stub for zero days
  const barPath = (i, x) => {
    const bx = m.left + band * i + (band - bw) / 2
    const h = Math.max(2, (x.total / max) * ih)
    const by = m.top + ih - h
    const rr = Math.min(4, bw / 2, h)
    return {
      d: `M${bx},${m.top + ih}V${by + rr}Q${bx},${by} ${bx + rr},${by}H${bx + bw - rr}Q${bx + bw},${by} ${bx + bw},${by + rr}V${m.top + ih}Z`,
      bx,
      by,
    }
  }
  const tip = hover && data[hover.i]

  return (
    <>
      <div className="relative flex-1 min-h-60" ref={boxRef}>
        {size.w > 0 && (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Daily collections for the last ${rangeDays} days, total ${lkr(total, true)}`}
            onMouseLeave={() => setHover(null)}
            className="block size-full overflow-visible"
          >
            <g>
              {ticks.map((v) => (
                <line
                  key={v}
                  className={`stroke-1 ${v === 0 ? 'stroke-input-border' : 'stroke-divider'}`}
                  x1={m.left}
                  x2={W - m.right}
                  y1={y(v)}
                  y2={y(v)}
                />
              ))}
            </g>
            <g>
              {ticks.map((v) => (
                <text key={v} x={m.left - 8} y={y(v) + 4} textAnchor="end" className="text-[11px] fill-muted">
                  {kLabel(v)}
                </text>
              ))}
              {data.map((x, i) =>
                (data.length - 1 - i) % labelEvery === 0 ? (
                  <text
                    key={x.date}
                    x={m.left + band * i + band / 2}
                    y={H - 6}
                    textAnchor="middle"
                    className="text-[11px] fill-muted"
                  >
                    {x.date === today ? 'Today' : shortDate(x.date)}
                  </text>
                ) : null,
              )}
            </g>
            <g>
              {data.map((x, i) => (
                <path
                  key={x.date}
                  className={`transition-[opacity] duration-120 ${x.total ? 'fill-primary' : 'fill-input-border'} ${hover ? (hover?.i === i ? 'opacity-100' : 'opacity-35') : ''}`}
                  d={barPath(i, x).d}
                />
              ))}
            </g>
            <g>
              {data.map((x, i) => (
                <rect
                  key={x.date}
                  className={`cursor-default ${hover?.i === i ? 'fill-[rgba(37,99,235,0.06)]' : 'fill-transparent'}`}
                  x={m.left + band * i}
                  y={m.top}
                  width={band}
                  height={ih}
                  onMouseEnter={(e) => {
                    const svg = e.currentTarget.ownerSVGElement.getBoundingClientRect()
                    const scale = svg.width / W
                    const { bx, by } = barPath(i, x)
                    setHover({ i, left: svg.left + (bx + bw / 2) * scale, top: svg.top + by * scale })
                  }}
                />
              ))}
            </g>
          </svg>
        )}
      </div>
      {/* Same numbers as a table for screen readers */}
      <table className="absolute size-px overflow-hidden [clip:rect(0_0_0_0)] whitespace-nowrap">
        <caption>Daily collections</caption>
        <tbody>
          <tr>
            <th className="px-[11px]">Date</th>
            <th className="px-[11px]">Payments</th>
            <th className="px-[11px]">Amount</th>
          </tr>
          {data.map((x) => (
            <tr key={x.date}>
              <td className="px-[11px] tabular-nums">{formatDate(x.date)}</td>
              <td className="px-[11px] tabular-nums">{x.count}</td>
              <td className="px-[11px] tabular-nums">{lkr(x.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {tip && (
        <div
          className="fixed px-3 py-2.5 z-60 pointer-events-none min-w-[150px] rounded-[6px] bg-body-text text-white text-[12px] shadow-[0_8px_24px_rgba(15,23,42,0.2)] [transform:translate(-50%,calc(-100%_-_10px))]"
          style={{ left: hover.left, top: hover.top }}
        >
          <span className="text-input-border">
            {new Date(`${tip.date}T00:00:00`).toLocaleDateString('en-GB', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            })}
          </span>
          <strong className="block mt-0.5 text-[14px]">{lkr(tip.total)}</strong>
          <span className="text-input-border">
            {tip.count} payment{tip.count === 1 ? '' : 's'}
          </span>
        </div>
      )}
    </>
  )
}

export default function BillingOverview() {
  const navigate = useNavigate()
  const paths = useBillingPaths()
  const [params] = useSearchParams()
  const [doctors] = useState(() => loadData('doctors'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const [invoices, setInvoices] = useState(() => loadData('invoices'))
  const [payments, setPayments] = useState(() => loadData('payments'))
  const today = todayISO()

  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || !e.key.startsWith('cc_')) return
      setAppointments(loadData('appointments'))
      setInvoices(loadData('invoices'))
      setPayments(loadData('payments'))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const [rangeDays, setRangeDays] = useState(() =>
    [7, 14, 30].includes(Number(params.get('range'))) ? Number(params.get('range')) : 14,
  )
  const [status, setStatus] = useState(() =>
    INVOICE_STATUSES.includes(params.get('status')) ? params.get('status') : 'All',
  )
  const [search, setSearch] = useState('')
  const [doctor, setDoctor] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)

  const docById = (id) => doctors.find((d) => d.id === id)
  const docName = (id) => {
    const d = docById(id)
    return d ? `${d.title} ${d.fullName}` : 'Removed doctor'
  }

  /* Paid amount + status for every invoice */
  const paid = paidByInvoice(payments)
  const rows = invoices
    .map((inv) => {
      const p = paid[inv.id] || 0
      return { inv, paid: p, balance: balanceDue(inv, p), status: invoiceStatus(inv, p) }
    })
    .sort((a, b) => (b.inv.date + b.inv.time).localeCompare(a.inv.date + a.inv.time))

  /* ---------- KPIs ---------- */
  const todays = payments.filter((p) => p.date === today)
  const monthStart = `${today.slice(0, 8)}01`
  const month = sum(payments.filter((p) => p.date >= monthStart && p.date <= today))
  // Same number of days last month, for a fair comparison
  const d = new Date(`${today}T00:00:00`)
  const lmStart = toISO(new Date(d.getFullYear(), d.getMonth() - 1, 1))
  const lmEnd = toISO(
    new Date(
      d.getFullYear(),
      d.getMonth() - 1,
      Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth(), 0).getDate()),
    ),
  )
  const lastMonth = sum(payments.filter((p) => p.date >= lmStart && p.date <= lmEnd))
  const monthChange = pct(month, lastMonth)
  const lmName = new Date(`${lmStart}T00:00:00`).toLocaleDateString('en-GB', { month: 'short' })
  const open = rows.filter((r) => r.balance > 0)
  const overdue = rows.filter((r) => r.status === 'Overdue')

  /* ---------- Chart + methods ---------- */
  const rangeData = (days, endOffset = 0) =>
    Array.from({ length: days }, (_, i) => {
      const date = addDays(today, i - days + 1 - endOffset)
      const list = payments.filter((p) => p.date === date)
      return { date, total: sum(list), count: list.length }
    })
  const chartData = rangeData(rangeDays)
  const chartTotal = sum(chartData, (x) => x.total)
  const chartChange = pct(
    chartTotal,
    sum(rangeData(rangeDays, rangeDays), (x) => x.total),
  )

  const from = addDays(today, -rangeDays + 1)
  const rangePays = payments.filter((p) => p.date >= from && p.date <= today)
  const rangeTotal = sum(rangePays)
  const methods = PAYMENT_METHODS.map((mth) => {
    const ps = rangePays.filter((p) => p.method === mth)
    return { mth, amount: sum(ps), count: ps.length }
  }).sort((a, b) => b.amount - a.amount)
  const topMethod = Math.max(1, ...methods.map((s) => s.amount))

  /* ---------- Invoices table ---------- */
  const filtered = (ignoreStatus) => {
    const q = search.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (ignoreStatus || status === 'All' || r.status === status) &&
        (!doctor || r.inv.doctorId === doctor) &&
        (!q ||
          [r.inv.id, r.inv.patientName, r.inv.patientId, docName(r.inv.doctorId)].some((s) =>
            s.toLowerCase().includes(q),
          )),
    )
  }
  const base = filtered(true)
  const list = filtered(false)
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const pageRows = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  /* ---------- Side lists ---------- */
  const billed = new Set(invoices.map((i) => i.appointmentId).filter(Boolean))
  const ready = appointments
    .filter((a) => a.status === 'Completed' && !billed.has(a.id))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const recent = [...payments].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 5)

  const exportCsv = () => {
    if (!list.length) {
      showToast('There are no invoices to export', 'error')
      return
    }
    const header = [
      'Invoice',
      'Date',
      'Due Date',
      'Patient',
      'Patient ID',
      'Doctor',
      'Total (LKR)',
      'Paid (LKR)',
      'Balance (LKR)',
      'Status',
    ]
    downloadCsv(`invoices-${today}.csv`, [
      header,
      ...list.map((r) => [
        r.inv.id,
        r.inv.date,
        r.inv.dueDate,
        r.inv.patientName,
        r.inv.patientId,
        docName(r.inv.doctorId),
        r.inv.total,
        r.paid,
        r.balance,
        r.status,
      ]),
    ])
    showToast(`Exported ${list.length} invoice${list.length === 1 ? '' : 's'}`)
  }

  const columns = [
    {
      key: 'invoice',
      label: 'INVOICE',
      render: (r) => (
        <>
          <div className="font-semibold text-primary whitespace-nowrap">{r.inv.id}</div>
          <div className="text-[12px] text-muted whitespace-nowrap">{formatDate(r.inv.date)}</div>
        </>
      ),
    },
    {
      key: 'patient',
      label: 'PATIENT',
      render: (r) => (
        <>
          <div className="font-medium whitespace-nowrap">{r.inv.patientName}</div>
          <div className="text-[12px] text-muted whitespace-nowrap">{r.inv.patientId}</div>
        </>
      ),
    },
    {
      key: 'doctor',
      label: 'DOCTOR',
      cellClassName: 'whitespace-normal!',
      render: (r) => (
        <>
          <div className="font-medium">{docName(r.inv.doctorId)}</div>
          <div className="text-[12px] text-muted">{docById(r.inv.doctorId)?.specialization || ''}</div>
        </>
      ),
    },
    {
      key: 'amount',
      label: 'AMOUNT',
      align: 'right',
      render: (r) => (
        <>
          <div className="font-semibold whitespace-nowrap tabular-nums">{lkr(r.inv.total, true)}</div>
          <div
            className={`text-[12px] whitespace-nowrap ${r.status === 'Overdue' ? 'text-danger font-semibold' : 'text-muted'}`}
          >
            {r.balance ? `Balance ${lkr(r.balance, true)}` : 'Fully paid'}
          </div>
        </>
      ),
    },
    { key: 'status', label: 'STATUS', render: (r) => <InvoiceStatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: '',
      render: (r) => (
        // stopPropagation: this button must not also open the quick view
        <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <ActionButton
            action="view"
            label={`Open invoice ${r.inv.id}`}
            onClick={() => navigate(paths.invoice(r.inv.id))}
          />
        </div>
      ),
    },
  ]

  const openRow = rows.find((r) => r.inv.id === openId)

  return (
    <ClinicPage
      crumbs={[{ label: 'Billing & Payments' }, { label: 'Overview' }]}
      title="Billing & Payments Overview"
      subtitle={`Track invoices, payments and outstanding balances · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
      actions={
        <>
          <Button variant="secondary" icon={<Icon name="download" />} onClick={exportCsv}>
            Export CSV
          </Button>
          <LinkButton icon={<Icon name="plus" />} to={paths.create}>
            Generate Invoice
          </LinkButton>
        </>
      }
    >
      <BillingModuleTabs />

      {/* KPI cards */}
      <section className="grid grid-cols-4 gap-4 mb-5 max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1">
        <KpiCard
          cls="green"
          icon="checkCircle"
          label="Today's Collections"
          value={lkr(sum(todays), true)}
          note={`${todays.length} payment${todays.length === 1 ? '' : 's'} received`}
        />
        <KpiCard
          cls="blue"
          icon="chart"
          label="Revenue This Month"
          value={lkr(month, true)}
          note={
            monthChange === null ? (
              'No data for last month'
            ) : (
              <>
                <span>
                  {monthChange >= 0 ? '▲' : '▼'} {Math.abs(monthChange)}%
                </span>{' '}
                vs {lmName} (same days)
              </>
            )
          }
        />
        <KpiCard
          cls="amber"
          icon="clock"
          label="Outstanding Balance"
          value={lkr(
            sum(open, (r) => r.balance),
            true,
          )}
          note={`${open.length} invoice${open.length === 1 ? '' : 's'} not fully paid`}
        />
        <KpiCard
          cls="red"
          icon="alert"
          label="Overdue"
          value={lkr(
            sum(overdue, (r) => r.balance),
            true,
          )}
          note={`${overdue.length} invoice${overdue.length === 1 ? '' : 's'} past due`}
        />
      </section>

      {/* Collections chart + payment methods */}
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-stretch gap-5 mb-5 max-[1280px]:grid-cols-1">
        <section className="flex flex-col border border-divider bg-white rounded-[10px]">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
            <div>
              <h2 className="text-[16px] leading-6 font-medium">Daily Collections</h2>
              <p className="text-[12px] text-muted">
                Payments received per day · {shortDate(chartData[0].date)} – {shortDate(today)}
              </p>
            </div>
            <div
              className="inline-flex gap-0.5 p-[3px] border border-divider rounded-[6px] bg-app-background"
              role="group"
              aria-label="Date range"
            >
              {[7, 14, 30].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={`px-3 h-[30px] rounded-[6px] font-semibold! text-[13px]! cursor-pointer ${n === rangeDays ? 'bg-white text-body-text shadow-[0_1px_2px_rgba(15,23,42,0.1)]' : 'text-muted hover:text-body-text'}`}
                  onClick={() => setRangeDays(n)}
                >
                  {n} days
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col p-5 flex-1 max-[640px]:p-3.5">
            <div className="flex items-baseline gap-2.5 mb-3">
              <span className="text-[22px] font-bold">{lkr(chartTotal, true)}</span>
              <span
                className={`text-[12px] font-semibold ${chartChange === null ? 'text-muted' : chartChange >= 0 ? 'text-success' : 'text-danger'}`}
              >
                {chartChange === null
                  ? ''
                  : `${chartChange >= 0 ? '▲' : '▼'} ${Math.abs(chartChange)}% vs previous ${rangeDays} days`}
              </span>
            </div>
            <CollectionsChart data={chartData} rangeDays={rangeDays} total={chartTotal} today={today} />
          </div>
        </section>

        <section className="border border-divider bg-white rounded-[10px]">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
            <div>
              <h2 className="text-[16px] leading-6 font-medium">Payment Methods</h2>
              <p className="text-[12px] text-muted">
                Last {rangeDays} days · {rangePays.length} payments
              </p>
            </div>
          </div>
          <div className="p-5 max-[640px]:p-3.5">
            <ul className="flex flex-col gap-[18px]">
              {methods.map((s) => (
                <li key={s.mth}>
                  <div className="flex justify-between gap-2 text-[13px]">
                    <span className="font-semibold">{s.mth}</span>
                    <span className="font-semibold whitespace-nowrap">{lkr(s.amount, true)}</span>
                  </div>
                  <div className="mt-2 mb-1.5 overflow-hidden h-2 rounded-full bg-table-header">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(s.amount / topMethod) * 100}%` }}
                    />
                  </div>
                  <div className="text-[12px] text-muted">
                    {s.count} payment{s.count === 1 ? '' : 's'} ·{' '}
                    {rangeTotal ? Math.round((s.amount / rangeTotal) * 100) : 0}% of total
                  </div>
                </li>
              ))}
              <li className="flex justify-between pt-3.5 border-t border-divider text-[13px] text-muted">
                <span>Total received</span>
                <strong className="text-body-text">{lkr(rangeTotal, true)}</strong>
              </li>
            </ul>
          </div>
        </section>
      </div>

      {/* Invoices + side lists */}
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 mb-5 max-[1280px]:grid-cols-1 max-[1500px]:grid-cols-1">
        <section className="border border-divider bg-white rounded-[10px]">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
            <div>
              <h2 className="text-[16px] leading-6 font-medium">Recent Invoices</h2>
              <p className="text-[12px] text-muted">Newest first · click a row for a quick view</p>
            </div>
            <LinkButton variant="secondary" to={paths.history}>
              View full history
            </LinkButton>
          </div>
          <div
            className="flex gap-1 px-5 border-b border-divider overflow-x-auto"
            role="tablist"
            aria-label="Filter by status"
          >
            {['All', ...INVOICE_STATUSES].map((t) => (
              <button
                type="button"
                key={t}
                className={`flex items-center gap-2 px-3 border-b-2 h-12 font-semibold! cursor-pointer whitespace-nowrap ${t === status ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-body-text'}`}
                role="tab"
                aria-selected={t === status}
                onClick={() => {
                  setStatus(t)
                  setPage(1)
                }}
              >
                {t}{' '}
                <span
                  className={`grid place-items-center px-[7px] min-w-[22px] h-5 rounded-full text-[11px] ${t === status ? 'bg-[#EFF6FF] text-primary' : 'bg-table-header text-muted'}`}
                >
                  {t === 'All' ? base.length : base.filter((r) => r.status === t).length}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 px-5 py-4">
            <SearchBar
              label="Search invoice, patient or doctor"
              className="flex-[1_1_240px]! w-auto! max-[640px]:ml-0! max-[640px]:flex-[1_1_100%]!"
              placeholder="Search invoice, patient or doctor..."
              value={search}
              onChange={(value) => {
                setSearch(value)
                setPage(1)
              }}
            />
            <Select
              value={doctor}
              onChange={(value) => {
                setDoctor(value)
                setPage(1)
              }}
              placeholder="All doctors"
              options={doctors.map((x) => ({
                value: x.id,
                label: `${x.title} ${x.fullName}`,
              }))}
              className="max-[640px]:ml-0 max-[640px]:flex-[1_1_100%]"
            />
          </div>
          <div className="px-5 pb-5">
            <Table
              className="[&_td]:px-[11px] [&_td]:tabular-nums [&_th]:px-[11px]"
              columns={columns}
              data={pageRows}
              rowKey={(r) => r.inv.id}
              onRowClick={(r) => setOpenId(r.inv.id)}
              emptyVariant="no-results"
              emptyTitle="No invoices found"
              emptyDescription="Try another status, doctor or search."
            />
            {list.length > 0 && (
              <Pagination
                className="mt-4"
                currentPage={current}
                totalPages={pages}
                totalItems={list.length}
                itemsPerPage={PAGE_SIZE}
                onPageChange={setPage}
              />
            )}
          </div>
        </section>

        <div className="flex flex-col gap-5 min-w-0 max-[1500px]:grid max-[1500px]:grid-cols-2 max-[1500px]:items-start max-[900px]:grid-cols-1">
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div>
                <h2 className="text-[16px] leading-6 font-medium">Ready to Bill</h2>
                <p className="text-[12px] text-muted">Completed visits without an invoice</p>
              </div>
              <span className="grid place-items-center px-2 min-w-[26px] h-6 rounded-full bg-[#FEF3C7] text-[#B45309] text-[12px] font-bold">
                {ready.length}
              </span>
            </div>
            <ul>
              {ready.length ? (
                <>
                  {ready.slice(0, 5).map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center gap-3 px-5 py-3 not-first:border-t not-first:border-t-divider"
                    >
                      <div className="grid place-items-center size-[34px] overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[12px] shrink-0">
                        {initials(a.patientName)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-medium">{a.patientName}</div>
                        <div className="text-[12px] text-muted whitespace-nowrap">
                          {docName(a.doctorId)} · {a.date === today ? 'Today' : shortDate(a.date)}, {formatTime(a.time)}
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        className="px-2.5! py-0! h-8! text-[13px]!"
                        onClick={() => navigate(paths.billVisit(a.id))}
                      >
                        Bill
                      </Button>
                    </li>
                  ))}
                  {ready.length > 5 && (
                    <li className="flex items-center justify-center gap-3 px-5 py-7 text-muted text-[13px] not-first:border-t not-first:border-t-divider">
                      + {ready.length - 5} more completed visits
                    </li>
                  )}
                </>
              ) : (
                <li className="flex items-center justify-center gap-3 px-5 py-7 text-muted text-[13px] not-first:border-t not-first:border-t-divider">
                  All completed visits have been billed.
                </li>
              )}
            </ul>
          </section>

          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div>
                <h2 className="text-[16px] leading-6 font-medium">Recent Payments</h2>
                <p className="text-[12px] text-muted">Latest money received</p>
              </div>
              <LinkButton variant="secondary" to={paths.payments}>
                View all
              </LinkButton>
            </div>
            <ul>
              {recent.length ? (
                recent.map((p) => {
                  const inv = invoices.find((i) => i.id === p.invoiceId)
                  return (
                    <li
                      key={p.id}
                      className="flex items-center gap-3 px-5 py-3 not-first:border-t not-first:border-t-divider"
                    >
                      <div className="grid place-items-center size-[34px] rounded-[6px] bg-[#DCFCE7] text-success shrink-0">
                        <Icon
                          name={p.method === 'Cash' ? 'receipt' : p.method === 'Insurance' ? 'shield' : 'check'}
                          size={16}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-medium">{inv ? inv.patientName : p.invoiceId}</div>
                        <div className="text-[12px] text-muted whitespace-nowrap">
                          {p.method} · {p.date === today ? 'Today' : shortDate(p.date)}, {formatTime(p.time)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-semibold whitespace-nowrap tabular-nums">{lkr(p.amount, true)}</div>
                        <div className="text-[12px] text-muted whitespace-nowrap">{p.invoiceId}</div>
                      </div>
                    </li>
                  )
                })
              ) : (
                <li className="flex items-center justify-center gap-3 px-5 py-7 text-muted text-[13px] not-first:border-t not-first:border-t-divider">
                  No payments yet.
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>

      {openRow && (
        <InvoiceQuickView
          row={openRow}
          payments={payments}
          docById={docById}
          docName={docName}
          onClose={() => setOpenId(null)}
        />
      )}
    </ClinicPage>
  )
}

function InvoiceQuickView({ row: r, payments, docById, docName, onClose }) {
  const paths = useBillingPaths()
  const apptPaths = useAppointmentPaths()
  useEscapeKey(true, onClose)
  const inv = r.inv
  const pays = payments.filter((p) => p.invoiceId === inv.id)
  return (
    <Modal
      isOpen
      size="lg"
      title={`Invoice ${inv.id}`}
      onClose={onClose}
      footer={
        <>
          <LinkButton variant="secondary" className="mr-auto" to={paths.invoice(inv.id)}>
            Full details
          </LinkButton>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {r.balance > 0 && (
            <LinkButton icon={<Icon name="plus" />} to={paths.collect(inv.id)}>
              Record Payment
            </LinkButton>
          )}
        </>
      }
    >
      <div className="flex items-center justify-between gap-3 mb-4 text-muted">
        <span>
          Issued {formatDate(inv.date)} · due {formatDate(inv.dueDate)}
        </span>
        <InvoiceStatusBadge status={r.status} />
      </div>
      <div className="grid grid-cols-3 gap-3.5 mb-[18px]">
        <div>
          <div className="text-[12px] text-muted">Patient</div>
          <div className="mt-0.5 font-medium">{inv.patientName}</div>
          <div className="text-[12px] text-muted whitespace-nowrap">{inv.patientId}</div>
        </div>
        <div>
          <div className="text-[12px] text-muted">Doctor</div>
          <div className="mt-0.5 font-medium">{docName(inv.doctorId)}</div>
          <div className="text-[12px] text-muted whitespace-nowrap">{docById(inv.doctorId)?.specialization || ''}</div>
        </div>
        <div>
          <div className="text-[12px] text-muted">Appointment</div>
          <div className="mt-0.5 font-medium">
            {inv.appointmentId ? (
              <Link className="font-semibold text-primary whitespace-nowrap" to={apptPaths.details(inv.appointmentId)}>
                {inv.appointmentId}
              </Link>
            ) : inv.walkIn ? (
              'Walk-in visit'
            ) : (
              'Earlier booking'
            )}
          </div>
          <div className="text-[12px] text-muted whitespace-nowrap">{formatTime(inv.time)}</div>
        </div>
      </div>
      <table className="w-full text-[13px]">
        <thead>
          <tr>
            <th className="py-2 border-b border-divider text-left text-[11px] uppercase tracking-[0.04em] text-muted">
              Description
            </th>
            <th className="py-2 pl-3 border-b border-divider text-right text-[11px] uppercase tracking-[0.04em] text-muted">
              Qty
            </th>
            <th className="py-2 pl-3 border-b border-divider text-right text-[11px] uppercase tracking-[0.04em] text-muted">
              Price
            </th>
            <th className="py-2 pl-3 border-b border-divider text-right text-[11px] uppercase tracking-[0.04em] text-muted">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {inv.items.map((it, i) => (
            <tr key={i}>
              <td className="py-2.5 border-b border-divider tabular-nums">{it.description}</td>
              <td className="py-2.5 pl-3 border-b border-divider tabular-nums text-right">{it.qty}</td>
              <td className="py-2.5 pl-3 border-b border-divider tabular-nums text-right">{lkr(it.price)}</td>
              <td className="py-2.5 pl-3 border-b border-divider tabular-nums text-right">{lkr(it.qty * it.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 ml-auto w-65 text-[13px]">
        <div className="flex justify-between py-1">
          <span>Subtotal</span>
          <span>{lkr(inv.subtotal)}</span>
        </div>
        {inv.discount > 0 && (
          <div className="flex justify-between py-1">
            <span>Discount · {inv.discountNote}</span>
            <span>− {lkr(inv.discount)}</span>
          </div>
        )}
        <div className="flex justify-between pt-2 pb-1 mt-1 border-t border-divider text-[15px] font-bold">
          <span>Total</span>
          <span>{lkr(inv.total)}</span>
        </div>
        <div className="flex justify-between py-1">
          <span>Paid</span>
          <span>{lkr(r.paid)}</span>
        </div>
        <div className="flex justify-between py-1">
          <span>Balance due</span>
          <span className={r.balance ? 'text-danger font-bold' : ''}>{lkr(r.balance)}</span>
        </div>
      </div>
      <div className="mt-5 mb-2 text-[13px] font-semibold">Payments</div>
      {pays.length ? (
        pays.map((p) => (
          <div
            key={p.id}
            className="flex justify-between gap-3 px-3 py-2.5 border border-divider rounded-[6px] text-[13px] not-first:mt-2"
          >
            <div>
              <strong>{lkr(p.amount)}</strong> · {p.method}
              {p.reference && (
                <>
                  {' '}
                  <span className="text-[12px] text-muted whitespace-nowrap">({p.reference})</span>
                </>
              )}
            </div>
            <div className="text-[12px] text-muted whitespace-nowrap">
              {formatStamp(`${p.date}T${p.time}`)} · {p.receivedBy}
            </div>
          </div>
        ))
      ) : (
        <p className="text-[12px] text-muted whitespace-nowrap">No payments recorded yet.</p>
      )}
    </Modal>
  )
}
