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
import './BillingOverview.css'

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
      <div className={`chart ${hover ? 'hovering' : ''}`} ref={boxRef}>
        {size.w > 0 && (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Daily collections for the last ${rangeDays} days, total ${lkr(total, true)}`}
            onMouseLeave={() => setHover(null)}
          >
            <g className="grid">
              {ticks.map((v) => (
                <line key={v} className={v === 0 ? 'base' : ''} x1={m.left} x2={W - m.right} y1={y(v)} y2={y(v)} />
              ))}
            </g>
            <g className="axis">
              {ticks.map((v) => (
                <text key={v} x={m.left - 8} y={y(v) + 4} textAnchor="end">
                  {kLabel(v)}
                </text>
              ))}
              {data.map((x, i) =>
                (data.length - 1 - i) % labelEvery === 0 ? (
                  <text key={x.date} x={m.left + band * i + band / 2} y={H - 6} textAnchor="middle">
                    {x.date === today ? 'Today' : shortDate(x.date)}
                  </text>
                ) : null,
              )}
            </g>
            <g>
              {data.map((x, i) => (
                <path
                  key={x.date}
                  className={`bar ${x.total ? '' : 'zero'} ${hover?.i === i ? 'on' : ''}`}
                  d={barPath(i, x).d}
                />
              ))}
            </g>
            <g>
              {data.map((x, i) => (
                <rect
                  key={x.date}
                  className={`hit ${hover?.i === i ? 'on' : ''}`}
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
      <table className="sr-only">
        <caption>Daily collections</caption>
        <tbody>
          <tr>
            <th>Date</th>
            <th>Payments</th>
            <th>Amount</th>
          </tr>
          {data.map((x) => (
            <tr key={x.date}>
              <td>{formatDate(x.date)}</td>
              <td>{x.count}</td>
              <td>{lkr(x.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {tip && (
        <div className="chart-tip" style={{ left: hover.left, top: hover.top }}>
          <span>
            {new Date(`${tip.date}T00:00:00`).toLocaleDateString('en-GB', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            })}
          </span>
          <strong>{lkr(tip.total)}</strong>
          <span>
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
          <div className="inv-id">{r.inv.id}</div>
          <div className="sub">{formatDate(r.inv.date)}</div>
        </>
      ),
    },
    {
      key: 'patient',
      label: 'PATIENT',
      render: (r) => (
        <>
          <div className="cell-main">{r.inv.patientName}</div>
          <div className="sub">{r.inv.patientId}</div>
        </>
      ),
    },
    {
      key: 'doctor',
      label: 'DOCTOR',
      cellClassName: 'wrap-cell',
      render: (r) => (
        <>
          <div className="cell-main">{docName(r.inv.doctorId)}</div>
          <div className="sub">{docById(r.inv.doctorId)?.specialization || ''}</div>
        </>
      ),
    },
    {
      key: 'amount',
      label: 'AMOUNT',
      align: 'right',
      render: (r) => (
        <>
          <div className="money">{lkr(r.inv.total, true)}</div>
          <div className={`sub ${r.status === 'Overdue' ? 'due' : ''}`}>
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
        <div className="row-actions" onClick={(e) => e.stopPropagation()}>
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
      scope="page-billing-overview"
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
      <section className="kpi-grid">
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
                <span className={monthChange >= 0 ? 'up' : 'down'}>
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
      <div className="bo-row top">
        <section className="card chart-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Daily Collections</h2>
              <p className="card-sub">
                Payments received per day · {shortDate(chartData[0].date)} – {shortDate(today)}
              </p>
            </div>
            <div className="range-toggle" role="group" aria-label="Date range">
              {[7, 14, 30].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={n === rangeDays ? 'active' : ''}
                  onClick={() => setRangeDays(n)}
                >
                  {n} days
                </button>
              ))}
            </div>
          </div>
          <div className="card-body">
            <div className="chart-total">
              <span className="chart-total-value">{lkr(chartTotal, true)}</span>
              <span className={`trend ${chartChange === null ? '' : chartChange >= 0 ? 'up' : 'down'}`}>
                {chartChange === null
                  ? ''
                  : `${chartChange >= 0 ? '▲' : '▼'} ${Math.abs(chartChange)}% vs previous ${rangeDays} days`}
              </span>
            </div>
            <CollectionsChart data={chartData} rangeDays={rangeDays} total={chartTotal} today={today} />
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Payment Methods</h2>
              <p className="card-sub">
                Last {rangeDays} days · {rangePays.length} payments
              </p>
            </div>
          </div>
          <div className="card-body">
            <ul className="methods">
              {methods.map((s) => (
                <li key={s.mth}>
                  <div className="method-top">
                    <span className="method-name">{s.mth}</span>
                    <span className="method-amount">{lkr(s.amount, true)}</span>
                  </div>
                  <div className="method-track">
                    <div className="method-bar" style={{ width: `${(s.amount / topMethod) * 100}%` }} />
                  </div>
                  <div className="method-sub">
                    {s.count} payment{s.count === 1 ? '' : 's'} ·{' '}
                    {rangeTotal ? Math.round((s.amount / rangeTotal) * 100) : 0}% of total
                  </div>
                </li>
              ))}
              <li className="methods-total">
                <span>Total received</span>
                <strong>{lkr(rangeTotal, true)}</strong>
              </li>
            </ul>
          </div>
        </section>
      </div>

      {/* Invoices + side lists */}
      <div className="bo-row">
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Recent Invoices</h2>
              <p className="card-sub">Newest first · click a row for a quick view</p>
            </div>
            <LinkButton variant="secondary" to={paths.history}>
              View full history
            </LinkButton>
          </div>
          <div className="status-tabs" role="tablist" aria-label="Filter by status">
            {['All', ...INVOICE_STATUSES].map((t) => (
              <button
                type="button"
                key={t}
                className={`status-tab ${t === status ? 'active' : ''}`}
                role="tab"
                aria-selected={t === status}
                onClick={() => {
                  setStatus(t)
                  setPage(1)
                }}
              >
                {t} <span className="cnt">{t === 'All' ? base.length : base.filter((r) => r.status === t).length}</span>
              </button>
            ))}
          </div>
          <div className="toolbar">
            <SearchBar
              label="Search invoice, patient or doctor"
              className="toolbar-search"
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
            />
          </div>
          <div className="table-body">
            <Table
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

        <div className="side-col">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Ready to Bill</h2>
                <p className="card-sub">Completed visits without an invoice</p>
              </div>
              <span className="count-pill">{ready.length}</span>
            </div>
            <ul className="mini-list">
              {ready.length ? (
                <>
                  {ready.slice(0, 5).map((a) => (
                    <li key={a.id}>
                      <div className="avatar">{initials(a.patientName)}</div>
                      <div className="mini-main">
                        <div className="cell-main">{a.patientName}</div>
                        <div className="sub">
                          {docName(a.doctorId)} · {a.date === today ? 'Today' : shortDate(a.date)}, {formatTime(a.time)}
                        </div>
                      </div>
                      <Button variant="secondary" className="compact" onClick={() => navigate(paths.billVisit(a.id))}>
                        Bill
                      </Button>
                    </li>
                  ))}
                  {ready.length > 5 && <li className="mini-empty">+ {ready.length - 5} more completed visits</li>}
                </>
              ) : (
                <li className="mini-empty">All completed visits have been billed.</li>
              )}
            </ul>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Recent Payments</h2>
                <p className="card-sub">Latest money received</p>
              </div>
              <LinkButton variant="secondary" to={paths.payments}>
                View all
              </LinkButton>
            </div>
            <ul className="mini-list">
              {recent.length ? (
                recent.map((p) => {
                  const inv = invoices.find((i) => i.id === p.invoiceId)
                  return (
                    <li key={p.id}>
                      <div className="method-icon">
                        <Icon
                          name={p.method === 'Cash' ? 'receipt' : p.method === 'Insurance' ? 'shield' : 'check'}
                          size={16}
                        />
                      </div>
                      <div className="mini-main">
                        <div className="cell-main">{inv ? inv.patientName : p.invoiceId}</div>
                        <div className="sub">
                          {p.method} · {p.date === today ? 'Today' : shortDate(p.date)}, {formatTime(p.time)}
                        </div>
                      </div>
                      <div className="mini-right">
                        <div className="money">{lkr(p.amount, true)}</div>
                        <div className="sub">{p.invoiceId}</div>
                      </div>
                    </li>
                  )
                })
              ) : (
                <li className="mini-empty">No payments yet.</li>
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
      <div className="modal-when">
        <span>
          Issued {formatDate(inv.date)} · due {formatDate(inv.dueDate)}
        </span>
        <InvoiceStatusBadge status={r.status} />
      </div>
      <div className="inv-meta">
        <div>
          <div className="d-label">Patient</div>
          <div className="d-value">{inv.patientName}</div>
          <div className="sub">{inv.patientId}</div>
        </div>
        <div>
          <div className="d-label">Doctor</div>
          <div className="d-value">{docName(inv.doctorId)}</div>
          <div className="sub">{docById(inv.doctorId)?.specialization || ''}</div>
        </div>
        <div>
          <div className="d-label">Appointment</div>
          <div className="d-value">
            {inv.appointmentId ? (
              <Link className="inv-id" to={apptPaths.details(inv.appointmentId)}>
                {inv.appointmentId}
              </Link>
            ) : inv.walkIn ? (
              'Walk-in visit'
            ) : (
              'Earlier booking'
            )}
          </div>
          <div className="sub">{formatTime(inv.time)}</div>
        </div>
      </div>
      <table className="items">
        <thead>
          <tr>
            <th>Description</th>
            <th className="num">Qty</th>
            <th className="num">Price</th>
            <th className="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          {inv.items.map((it, i) => (
            <tr key={i}>
              <td>{it.description}</td>
              <td className="num">{it.qty}</td>
              <td className="num">{lkr(it.price)}</td>
              <td className="num">{lkr(it.qty * it.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="totals">
        <div>
          <span>Subtotal</span>
          <span>{lkr(inv.subtotal)}</span>
        </div>
        {inv.discount > 0 && (
          <div>
            <span>Discount · {inv.discountNote}</span>
            <span>− {lkr(inv.discount)}</span>
          </div>
        )}
        <div className="grand">
          <span>Total</span>
          <span>{lkr(inv.total)}</span>
        </div>
        <div>
          <span>Paid</span>
          <span>{lkr(r.paid)}</span>
        </div>
        <div>
          <span>Balance due</span>
          <span className={r.balance ? 'bal' : ''}>{lkr(r.balance)}</span>
        </div>
      </div>
      <div className="pay-head">Payments</div>
      {pays.length ? (
        pays.map((p) => (
          <div key={p.id} className="pay-row">
            <div>
              <strong>{lkr(p.amount)}</strong> · {p.method}
              {p.reference && (
                <>
                  {' '}
                  <span className="sub">({p.reference})</span>
                </>
              )}
            </div>
            <div className="sub">
              {formatStamp(`${p.date}T${p.time}`)} · {p.receivedBy}
            </div>
          </div>
        ))
      ) : (
        <p className="sub">No payments recorded yet.</p>
      )}
    </Modal>
  )
}
