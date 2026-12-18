/* Billing History — Oshani
   Filters can come from the link, e.g.
   ?patient=PAT-2026-0012       one patient's bills
   ?status=Overdue&range=90 */

import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import DatePicker from '../../../components/common/DatePicker.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import BillingModuleTabs from '../../../components/project-specific/BillingModuleTabs.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import GroupedTable from '../../../components/project-specific/GroupedTable.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import InvoiceStatusBadge from '../../../components/project-specific/InvoiceStatusBadge.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import {
  INVOICE_STATUSES,
  balanceDue,
  invoiceStatus,
  lkr,
  roundMoney,
} from '../../../features/other-modules/billing.js'
import { loadData } from '../../../features/other-modules/clinicData.js'
import useBillingPaths from '../../../hooks/useBillingPaths.js'
import { addDays, downloadCsv, formatDate, plural, toISO, todayISO } from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'

const summaryTone = { ok: 'text-success', due: 'text-danger', '': '' }

const RANGES = ['all', 'month', 'lastmonth', '30', '90', 'custom']
const RANGE_LABEL = { month: 'This month', lastmonth: 'Last month', 30: 'Last 30 days', 90: 'Last 90 days' }
const SORT_KEY = {
  date: (r) => r.inv.date + r.inv.time + r.inv.id,
  patient: (r) => r.inv.patientName.toLowerCase(),
  total: (r) => r.inv.total,
  balance: (r) => r.balance,
}
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0)
const monthKey = (iso) => iso.slice(0, 7)
const monthName = (key) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

function SummaryCell({ icon, label, value, sub, cls = '' }) {
  return (
    <div className="px-[22px] py-[18px] min-w-0 not-first:border-l not-first:border-l-divider">
      <div className="flex items-center gap-2 text-[12px] text-muted">
        <Icon name={icon} className="size-4 text-muted" /> {label}
      </div>
      <div className={`mt-1.5 text-[20px] font-bold whitespace-nowrap tabular-nums ${summaryTone[cls]}`}>{value}</div>
      <div className="mt-0.5 text-[12px] text-muted">{sub}</div>
    </div>
  )
}

export default function BillingHistory() {
  const navigate = useNavigate()
  const paths = useBillingPaths()
  const [params] = useSearchParams()
  const [doctors] = useState(() => loadData('doctors'))
  const [invoices] = useState(() => loadData('invoices'))
  const [payments] = useState(() => loadData('payments'))
  const today = todayISO()

  const docById = (id) => doctors.find((d) => d.id === id)
  const docName = (id) => {
    const d = docById(id)
    return d ? `${d.title} ${d.fullName}` : 'Removed doctor'
  }

  /* Every invoice with what was paid, how, and its status */
  const payBy = {}
  payments.forEach((p) => {
    ;(payBy[p.invoiceId] ||= []).push(p)
  })
  const rows = invoices.map((inv) => {
    const pays = payBy[inv.id] || []
    const paid = roundMoney(sum(pays, (p) => p.amount))
    return {
      inv,
      paid,
      balance: balanceDue(inv, paid),
      status: invoiceStatus(inv, paid),
      methods: [...new Set(pays.map((p) => p.method))],
      search: [inv.id, inv.patientName, inv.patientId, inv.phone, docName(inv.doctorId)].join(' ').toLowerCase(),
    }
  })

  /* ---------- Filter state ---------- */
  const [f, setF] = useState(() => ({
    search: '',
    range: RANGES.includes(params.get('range')) ? params.get('range') : 'all',
    from: '',
    to: '',
    status: INVOICE_STATUSES.includes(params.get('status')) ? params.get('status') : '',
    doctor: doctors.some((d) => d.id === params.get('doctor')) ? params.get('doctor') : '',
    type: '',
    patient: params.get('patient') || '',
  }))
  const [sort, setSort] = useState({ key: 'date', dir: 'desc' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const setFilter = (patch) => {
    setF((s) => ({ ...s, ...patch }))
    setPage(1)
  }

  const rangeDates = () => {
    const d = new Date(`${today}T00:00:00`)
    switch (f.range) {
      case 'month':
        return [`${today.slice(0, 8)}01`, today]
      case 'lastmonth':
        return [
          toISO(new Date(d.getFullYear(), d.getMonth() - 1, 1)),
          toISO(new Date(d.getFullYear(), d.getMonth(), 0)),
        ]
      case '30':
        return [addDays(today, -29), today]
      case '90':
        return [addDays(today, -89), today]
      case 'custom':
        return [f.from || '0000-01-01', f.to || '9999-12-31']
      default:
        return ['0000-01-01', '9999-12-31']
    }
  }

  const [from, to] = rangeDates()
  const q = f.search.trim().toLowerCase()
  const dir = sort.dir === 'asc' ? 1 : -1
  const keyOf = SORT_KEY[sort.key]
  const list = rows
    .filter(
      (r) =>
        r.inv.date >= from &&
        r.inv.date <= to &&
        (!q || r.search.includes(q)) &&
        (!f.status || r.status === f.status) &&
        (!f.doctor || r.inv.doctorId === f.doctor) &&
        (!f.type || (f.type === 'walkin') === !!r.inv.walkIn) &&
        (!f.patient || r.inv.patientId === f.patient),
    )
    .sort((a, b) => {
      const x = keyOf(a)
      const y = keyOf(b)
      if (x === y) return (b.inv.date + b.inv.time).localeCompare(a.inv.date + a.inv.time)
      return (x > y ? 1 : -1) * dir
    })

  /* ---------- Summary ---------- */
  const billed = sum(list, (r) => r.inv.total)
  const collected = sum(list, (r) => r.paid)
  const outstanding = sum(list, (r) => r.balance)
  const discounts = sum(list, (r) => r.inv.discount || 0)
  const overdueCount = list.filter((r) => r.status === 'Overdue').length
  const walkins = list.filter((r) => r.inv.walkIn).length

  /* ---------- Active filter chips ---------- */
  const chips = []
  if (f.patient) {
    const r = rows.find((x) => x.inv.patientId === f.patient)
    chips.push(['patient', `Patient: ${r ? r.inv.patientName : f.patient}`])
  }
  if (f.range === 'custom' && (f.from || f.to))
    chips.push(['range', `${f.from ? formatDate(f.from) : 'Start'} – ${f.to ? formatDate(f.to) : 'Today'}`])
  else if (RANGE_LABEL[f.range]) chips.push(['range', RANGE_LABEL[f.range]])
  if (f.status) chips.push(['status', f.status])
  if (f.doctor) chips.push(['doctor', docName(f.doctor)])
  if (f.type) chips.push(['type', f.type === 'walkin' ? 'Walk-ins' : 'Appointments'])
  if (q) chips.push(['search', `"${f.search.trim()}"`])

  const CLEARED = {
    range: { range: 'all', from: '', to: '' },
    status: { status: '' },
    doctor: { doctor: '' },
    type: { type: '' },
    search: { search: '' },
    patient: { patient: '' },
  }
  const clearAll = () => setFilter(Object.assign({}, ...Object.values(CLEARED)))

  /* ---------- Page ---------- */
  const pages = Math.max(1, Math.ceil(list.length / pageSize))
  const current = Math.min(page, pages)
  const start = (current - 1) * pageSize
  const pageRows = list.slice(start, start + pageSize)

  // Month totals (over all filtered invoices, not just this page)
  const months = {}
  list.forEach((r) => {
    const m = (months[monthKey(r.inv.date)] ||= { count: 0, total: 0 })
    m.count++
    m.total += r.inv.total
  })

  const sortBy = (key) => {
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'patient' ? 'asc' : 'desc' },
    )
    setPage(1)
  }

  // Month headings make sense only while the list is in date order
  const groups = []
  pageRows.forEach((r) => {
    const key = sort.key === 'date' ? monthKey(r.inv.date) : 'all'
    if (groups[groups.length - 1]?.key === key) {
      groups[groups.length - 1].rows.push(r)
      return
    }
    groups.push({
      key,
      rows: [r],
      heading:
        key === 'all' ? null : (
          <>
            <strong>{monthName(key)}</strong>
            <span>
              {plural(months[key].count, 'invoice')} · <strong>{lkr(months[key].total, true)}</strong> billed
            </span>
          </>
        ),
    })
  })

  const columns = [
    {
      key: 'date',
      label: 'INVOICE',
      sortable: true,
      render: (r) => (
        <>
          <div className="font-semibold text-primary whitespace-nowrap">{r.inv.id}</div>
          <div className="text-[12px] text-muted">
            {formatDate(r.inv.date)}
            {r.inv.walkIn && (
              <span className="inline-block px-1.5 py-px ml-1.5 rounded-[4px] bg-table-header text-muted text-[10px] font-semibold uppercase tracking-[0.04em] [vertical-align:1px]">
                Walk-in
              </span>
            )}
          </div>
        </>
      ),
    },
    {
      key: 'patient',
      label: 'PATIENT',
      sortable: true,
      render: (r) => (
        <>
          <div className="font-medium">{r.inv.patientName}</div>
          <div className="text-[12px] text-muted">{r.inv.patientId}</div>
        </>
      ),
    },
    {
      key: 'doctor',
      label: 'DOCTOR',
      render: (r) => (
        <>
          <div className="font-medium">{docName(r.inv.doctorId)}</div>
          <div className="text-[12px] text-muted">{docById(r.inv.doctorId)?.specialization || ''}</div>
        </>
      ),
    },
    {
      key: 'total',
      label: 'TOTAL',
      sortable: true,
      align: 'right',
      render: (r) => (
        <>
          <div className="font-semibold whitespace-nowrap tabular-nums">{lkr(r.inv.total, true)}</div>
          <div className="text-[12px] text-muted">{plural(r.inv.items.length, 'item')}</div>
        </>
      ),
    },
    {
      key: 'paid',
      label: 'PAID',
      align: 'right',
      render: (r) => (
        <>
          <div className={`whitespace-nowrap tabular-nums ${r.paid ? 'font-semibold' : 'font-medium text-muted'}`}>
            {r.paid ? lkr(r.paid, true) : '—'}
          </div>
          <div className="text-[12px] text-muted">{r.methods.join(', ') || 'No payment'}</div>
        </>
      ),
    },
    {
      key: 'balance',
      label: 'BALANCE',
      sortable: true,
      align: 'right',
      render: (r) => (
        <>
          <div
            className={`whitespace-nowrap tabular-nums ${r.balance ? (r.status === 'Overdue' ? 'font-semibold text-danger' : 'font-semibold') : 'font-medium text-muted'}`}
          >
            {r.balance ? lkr(r.balance, true) : '—'}
          </div>
          <div className="text-[12px] text-muted">{r.balance ? `Due ${formatDate(r.inv.dueDate)}` : 'Settled'}</div>
        </>
      ),
    },
    { key: 'status', label: 'STATUS', render: (r) => <InvoiceStatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: '',
      render: (r) => (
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

  const exportCsv = () => {
    if (!list.length) {
      showToast('Nothing to export: no invoices match the filters', 'error')
      return
    }
    const header = [
      'Invoice',
      'Date',
      'Due Date',
      'Patient',
      'Patient ID',
      'Phone',
      'Doctor',
      'Visit',
      'Items',
      'Subtotal',
      'Discount',
      'Total',
      'Paid',
      'Balance',
      'Methods',
      'Status',
    ]
    downloadCsv(`billing-history-${today}.csv`, [
      header,
      ...list.map((r) => [
        r.inv.id,
        r.inv.date,
        r.inv.dueDate,
        r.inv.patientName,
        r.inv.patientId,
        r.inv.phone,
        docName(r.inv.doctorId),
        r.inv.walkIn ? 'Walk-in' : r.inv.appointmentId || 'Appointment',
        r.inv.items.map((it) => `${it.description} x${it.qty}`).join('; '),
        r.inv.subtotal,
        r.inv.discount || 0,
        r.inv.total,
        r.paid,
        r.balance,
        r.methods.join('/'),
        r.status,
      ]),
    ])
    showToast(`Exported ${list.length} invoices`)
  }

  return (
    <ClinicPage
      crumbs={[{ label: 'Billing & Payments', to: paths.home }, { label: 'Billing History' }]}
      title="Billing History"
      subtitle="Every invoice issued at the clinic. Filter, sort and export."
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

      {/* Totals for the filtered invoices */}
      <section className="grid grid-cols-5 mb-5 border border-divider bg-white rounded-[10px] max-[1000px]:grid-cols-2">
        <SummaryCell
          icon="fileText"
          label="Invoices"
          value={list.length.toLocaleString('en-LK')}
          sub={`${walkins} walk-in${walkins === 1 ? '' : 's'}`}
        />
        <SummaryCell
          icon="receipt"
          label="Total billed"
          value={lkr(billed, true)}
          sub={list.length ? `Avg ${lkr(Math.round(billed / list.length), true)} per invoice` : '—'}
        />
        <SummaryCell
          icon="checkCircle"
          label="Collected"
          value={lkr(collected, true)}
          sub={`${billed ? Math.round((collected / billed) * 100) : 0}% of billed`}
          cls="ok"
        />
        <SummaryCell
          icon="clock"
          label="Outstanding"
          value={lkr(outstanding, true)}
          sub={`${overdueCount} overdue`}
          cls={outstanding ? 'due' : ''}
        />
        <SummaryCell
          icon="tag"
          label="Discounts given"
          value={lkr(discounts, true)}
          sub={`${list.filter((r) => r.inv.discount).length} invoices`}
        />
      </section>

      <section className="border border-divider bg-white rounded-[10px]">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 px-5 py-4 border-b border-divider">
          <SearchBar
            label="Search invoice no., patient, phone or doctor"
            className="flex-[1_1_240px]! w-auto! max-w-85!"
            placeholder="Search invoice no., patient, phone or doctor..."
            value={f.search}
            onChange={(value) => setFilter({ search: value })}
          />
          <Select
            value={f.range}
            onChange={(value) => setFilter({ range: value })}
            options={[
              {
                value: 'all',
                label: 'All time',
              },
              {
                value: 'month',
                label: 'This month',
              },
              {
                value: 'lastmonth',
                label: 'Last month',
              },
              {
                value: '30',
                label: 'Last 30 days',
              },
              {
                value: '90',
                label: 'Last 90 days',
              },
              {
                value: 'custom',
                label: 'Custom range...',
              },
            ]}
          />
          {f.range === 'custom' && (
            <div className="flex items-center gap-1.5 text-[13px] text-muted">
              <DatePicker
                aria-label="From date"
                max={today}
                value={f.from}
                onChange={(value) => {
                  const v = value
                  setFilter({ from: v, ...(f.to && f.to < v ? { to: v } : {}) })
                }}
              />
              <span>to</span>
              <DatePicker
                aria-label="To date"
                min={f.from || undefined}
                max={today}
                value={f.to}
                onChange={(value) => setFilter({ to: value })}
              />
            </div>
          )}
          <Select
            value={f.status}
            onChange={(value) => setFilter({ status: value })}
            placeholder="All statuses"
            options={INVOICE_STATUSES}
          />
          <Select
            value={f.doctor}
            onChange={(value) => setFilter({ doctor: value })}
            placeholder="All doctors"
            options={doctors.map((d) => ({
              value: d.id,
              label: `${d.title} ${d.fullName}`,
            }))}
          />
          <Select
            value={f.type}
            onChange={(value) => setFilter({ type: value })}
            placeholder="All visits"
            options={[
              {
                value: 'appointment',
                label: 'Appointments',
              },
              {
                value: 'walkin',
                label: 'Walk-ins',
              },
            ]}
          />
          {chips.length > 0 && (
            <Button variant="secondary" onClick={clearAll}>
              Clear filters
            </Button>
          )}
        </div>
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-2 px-5 py-3 border-b border-divider bg-app-background">
            {chips.map(([k, text]) => (
              <span
                key={k}
                className="inline-flex items-center gap-1.5 pr-1.5 pl-3 h-7 rounded-full bg-[#EFF6FF] text-primary text-[12px] font-semibold"
              >
                {text}
                <button
                  type="button"
                  title="Remove filter"
                  onClick={() => setFilter(CLEARED[k])}
                  className="grid place-items-center size-5 rounded-full text-[inherit] cursor-pointer hover:bg-[rgba(37,99,235,0.12)]"
                >
                  <Icon name="x" className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="p-5">
          {list.length ? (
            <GroupedTable
              columns={columns}
              groups={groups}
              rowKey={(r) => r.inv.id}
              sortBy={sort.key}
              sortDirection={sort.dir}
              onSort={sortBy}
              onRowClick={(r) => navigate(paths.invoice(r.inv.id))}
            />
          ) : (
            <EmptyState
              variant="no-results"
              title="No invoices match these filters"
              description="Try a wider date range or clear the filters."
            />
          )}
          {list.length > 0 && (
            <div className="flex items-end gap-4 mt-4 max-[640px]:flex-col max-[640px]:items-stretch">
              <Select
                aria-label="Rows per page"
                className="flex items-center gap-2 w-[110px]"
                value={String(pageSize)}
                onChange={(value) => {
                  setPageSize(Number(value))
                  setPage(1)
                }}
                options={['10', '20', '50'].map((n) => ({ value: n, label: `${n} rows` }))}
              />
              <Pagination
                className="flex-1"
                currentPage={current}
                totalPages={pages}
                totalItems={list.length}
                itemsPerPage={pageSize}
                onPageChange={(p) => {
                  setPage(p)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              />
            </div>
          )}
        </div>
      </section>
    </ClinicPage>
  )
}
