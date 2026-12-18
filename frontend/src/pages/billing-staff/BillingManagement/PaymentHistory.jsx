/* Payment Recording & Payment History — Oshani
   Open with ?invoice=INV-2026-0001 to start recording a payment for that invoice. */

import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import DatePicker from '../../../components/common/DatePicker.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import InputField from '../../../components/common/InputField.jsx'
import { Modal } from '../../../components/common/Overlays.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import BillingModuleTabs from '../../../components/project-specific/BillingModuleTabs.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import GroupedTable from '../../../components/project-specific/GroupedTable.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import InvoiceStatusBadge from '../../../components/project-specific/InvoiceStatusBadge.jsx'
import KpiCard from '../../../components/project-specific/KpiCard.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import {
  PAYMENT_METHODS,
  PAYMENT_REF,
  balanceDue,
  invoiceStatus,
  isMoneyAmount,
  lkr,
  paidByInvoice,
  roundMoney,
} from '../../../features/other-modules/billing.js'
import { CLINIC, loadData, nextId, saveData } from '../../../features/other-modules/clinicData.js'
import useAuth from '../../../hooks/useAuth.js'
import useBillingPaths from '../../../hooks/useBillingPaths.js'
import useEscapeKey from '../../../hooks/useEscapeKey.js'
import {
  addDays,
  downloadCsv,
  formatDate,
  formatStamp,
  formatTime,
  fromMinutes,
  nowMin,
  plural,
  todayISO,
} from '../../../utils/format.js'
import { printArea } from '../../../utils/printArea.js'
import { showToast } from '../../../utils/showToast.jsx'

const PAGE_SIZE = 10
const METHOD_ICON = { Cash: 'receipt', Card: 'check', 'Online Transfer': 'rotate', Insurance: 'shield' }
const sum = (list) => list.reduce((s, p) => s + p.amount, 0)
const byTime = (a, b) => (a.date + a.time + a.id).localeCompare(b.date + b.time + b.id)

export default function PaymentHistory() {
  const paths = useBillingPaths()
  const printRef = useRef(null)
  const [params] = useSearchParams()
  const [invoices] = useState(() => loadData('invoices'))
  const [payments, setPayments] = useState(() => loadData('payments'))
  const today = todayISO()
  const invById = (id) => invoices.find((i) => i.id === id)
  const rangeFrom = (r) =>
    ({ today, 7: addDays(today, -6), 30: addDays(today, -29), month: `${today.slice(0, 8)}01`, all: '0000-01-01' })[r]
  const dayLabel = (iso) =>
    iso === today
      ? 'Today'
      : iso === addDays(today, -1)
        ? 'Yesterday'
        : new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'cc_payments') setPayments(loadData('payments'))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /* Balance left after each payment */
  const after = {}
  const running = {}
  ;[...payments].sort(byTime).forEach((p) => {
    const inv = invById(p.invoiceId)
    running[p.invoiceId] = roundMoney((running[p.invoiceId] || 0) + p.amount)
    after[p.id] = inv ? balanceDue(inv, running[p.invoiceId]) : 0
  })
  const paidMap = paidByInvoice(payments)

  /* ---------- KPIs ---------- */
  const todays = payments.filter((p) => p.date === today)
  const week = payments.filter((p) => p.date >= addDays(today, -6) && p.date <= today)
  const prevWeek = payments.filter((p) => p.date >= addDays(today, -13) && p.date <= addDays(today, -7))
  const weekChange = sum(prevWeek) ? Math.round(((sum(week) - sum(prevWeek)) / sum(prevWeek)) * 100) : null
  const month = payments.filter((p) => p.date >= addDays(today, -29) && p.date <= today)
  const openInvs = invoices.filter((i) => (paidMap[i.id] || 0) < i.total)
  const openBal = openInvs.reduce((s, i) => s + balanceDue(i, paidMap[i.id]), 0)

  /* ---------- History filters ---------- */
  const [method, setMethod] = useState('')
  const [search, setSearch] = useState('')
  const [range, setRange] = useState('7')
  const [cashier, setCashier] = useState('')
  const [page, setPage] = useState(1)
  const [flashId, setFlashId] = useState(null)
  const [receiptId, setReceiptId] = useState(null)
  const closeReceipt = () => setReceiptId(null)
  useEscapeKey(Boolean(receiptId), closeReceipt)

  const filtered = (ignoreMethod) => {
    const from = rangeFrom(range)
    const q = search.trim().toLowerCase()
    return payments
      .filter((p) => {
        if (p.date < from) return false
        if (!ignoreMethod && method && p.method !== method) return false
        if (cashier && p.receivedBy !== cashier) return false
        if (!q) return true
        const inv = invById(p.invoiceId)
        return [p.id, p.invoiceId, p.reference, inv && inv.patientName, inv && inv.patientId].some((s) =>
          String(s || '')
            .toLowerCase()
            .includes(q),
        )
      })
      .sort((a, b) => byTime(b, a))
  }
  const base = filtered(true)
  const list = filtered(false)
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const start = (current - 1) * PAGE_SIZE
  const pageRows = list.slice(start, start + PAGE_SIZE)
  const days = {}
  list.forEach((p) => {
    const d = (days[p.date] ||= { n: 0, total: 0 })
    d.n++
    d.total += p.amount
  })
  const cashiers = [...new Set(payments.map((p) => p.receivedBy))].sort()

  const exportCsv = () => {
    if (!list.length) {
      showToast('Nothing to export for these filters', 'error')
      return
    }
    const header = [
      'Receipt',
      'Date',
      'Time',
      'Invoice',
      'Patient',
      'Method',
      'Reference',
      'Received by',
      'Amount (LKR)',
      'Balance after (LKR)',
    ]
    downloadCsv(`payments-${today}.csv`, [
      header,
      ...list.map((p) => {
        const inv = invById(p.invoiceId)
        return [
          p.id,
          p.date,
          p.time,
          p.invoiceId,
          inv ? inv.patientName : '',
          p.method,
          p.reference,
          p.receivedBy,
          p.amount,
          after[p.id] ?? '',
        ]
      }),
    ])
    showToast(`Exported ${list.length} payments`)
  }

  /* After a payment is saved: show it at the top of the list */
  const onRecorded = (p) => {
    setPayments(loadData('payments'))
    setFlashId(p.id)
    setPage(1)
    if (p.date < rangeFrom(range)) setRange('all')
  }

  // One group of rows per day
  const groups = []
  pageRows.forEach((p) => {
    if (groups[groups.length - 1]?.key === p.date) {
      groups[groups.length - 1].rows.push(p)
      return
    }
    groups.push({
      key: p.date,
      rows: [p],
      heading: (
        <>
          <strong>{dayLabel(p.date)}</strong>
          <span>
            {plural(days[p.date].n, 'payment')} · <strong>{lkr(days[p.date].total, true)}</strong>
          </span>
        </>
      ),
    })
  })

  const columns = [
    {
      key: 'receipt',
      label: 'RECEIPT',
      render: (p) => (
        <>
          <div className="font-semibold whitespace-nowrap">{p.id}</div>
          <div className="text-[12px] text-muted">{formatTime(p.time)}</div>
        </>
      ),
    },
    {
      key: 'invoice',
      label: 'INVOICE / PATIENT',
      render: (p) => (
        <>
          <Link
            className="text-primary font-semibold whitespace-nowrap hover:underline"
            to={paths.invoice(p.invoiceId)}
          >
            {p.invoiceId}
          </Link>
          <div className="text-[12px] text-muted">{invById(p.invoiceId)?.patientName || 'Removed invoice'}</div>
        </>
      ),
    },
    {
      key: 'method',
      label: 'METHOD',
      render: (p) => (
        <>
          <div className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
            <Icon name={METHOD_ICON[p.method] || 'receipt'} size={15} className="size-[15px] text-muted" /> {p.method}
          </div>
          <div className="truncate text-[12px] text-muted max-w-[170px]" title={p.reference}>
            {p.reference || '—'}
          </div>
        </>
      ),
    },
    { key: 'by', label: 'RECEIVED BY', cellClassName: 'whitespace-normal!', render: (p) => p.receivedBy },
    {
      key: 'amount',
      label: 'AMOUNT',
      align: 'right',
      render: (p) => (
        <>
          <div className="font-bold whitespace-nowrap tabular-nums">{lkr(p.amount)}</div>
          <div className="text-[12px] text-muted">
            {after[p.id] ? (
              `${lkr(after[p.id], true)} left`
            ) : (
              <span className="text-success font-semibold">✓ Settled</span>
            )}
          </div>
        </>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (p) => (
        <div className="flex justify-end gap-1.5">
          <ActionButton action="view" label={`Receipt ${p.id}`} onClick={() => setReceiptId(p.id)} />
        </div>
      ),
    },
  ]

  const receipt = receiptId && payments.find((x) => x.id === receiptId)

  return (
    <ClinicPage
      crumbs={[{ label: 'Billing & Payments', to: paths.home }, { label: 'Payments' }]}
      title="Payment Recording & History"
      subtitle="Record money received against invoices and look up past payments."
      actions={
        <Button variant="secondary" icon={<Icon name="download" />} onClick={exportCsv}>
          Export CSV
        </Button>
      }
    >
      <BillingModuleTabs />

      <section className="grid grid-cols-4 gap-4 mb-5 max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1">
        <KpiCard
          cls="green"
          icon="checkCircle"
          label="Collected Today"
          value={lkr(sum(todays), true)}
          note={`${todays.length} payment${todays.length === 1 ? '' : 's'}`}
        />
        <KpiCard
          cls="blue"
          icon="calendar"
          label="Last 7 Days"
          value={lkr(sum(week), true)}
          note={
            weekChange === null
              ? `${week.length} payments`
              : `${weekChange >= 0 ? '▲' : '▼'} ${Math.abs(weekChange)}% vs previous 7 days`
          }
        />
        <KpiCard
          cls="violet"
          icon="receipt"
          label="Average Payment"
          value={lkr(month.length ? Math.round(sum(month) / month.length) : 0, true)}
          note="Over the last 30 days"
        />
        <KpiCard
          cls="amber"
          icon="clock"
          label="Awaiting Payment"
          value={lkr(openBal, true)}
          note={`${openInvs.length} invoice${openInvs.length === 1 ? '' : 's'} with a balance`}
        />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 max-[1280px]:grid-cols-1">
        {/* History */}
        <section className="border border-divider bg-white rounded-[10px]">
          <div
            className="flex gap-1 px-4 border-b border-divider overflow-x-auto"
            role="tablist"
            aria-label="Filter by payment method"
          >
            {[['', 'All methods'], ...PAYMENT_METHODS.map((m) => [m, m])].map(([key, name]) => {
              const ps = key ? base.filter((p) => p.method === key) : base
              return (
                <button
                  type="button"
                  key={name}
                  className={`group flex flex-col items-start gap-0.5 px-3 pt-3 pb-2.5 border-b-2 cursor-pointer whitespace-nowrap ${method === key ? 'border-primary' : 'border-transparent'}`}
                  role="tab"
                  aria-selected={method === key}
                  onClick={() => {
                    setMethod(key)
                    setPage(1)
                  }}
                >
                  <span
                    className={`font-semibold ${method === key ? 'text-primary' : 'text-muted group-hover:text-body-text'}`}
                  >
                    {name}
                  </span>
                  <span className="text-[12px] text-muted">
                    {ps.length} · {lkr(sum(ps), true)}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-2.5 px-5 py-3.5 border-b border-divider">
            <SearchBar
              label="Search receipt, invoice, patient or reference"
              className="flex-[1_1_240px]! w-auto!"
              placeholder="Search receipt, invoice, patient or reference..."
              value={search}
              onChange={(value) => {
                setSearch(value)
                setPage(1)
              }}
            />
            <Select
              value={range}
              onChange={(value) => {
                setRange(value)
                setPage(1)
              }}
              options={[
                {
                  value: 'today',
                  label: 'Today',
                },
                {
                  value: '7',
                  label: 'Last 7 days',
                },
                {
                  value: '30',
                  label: 'Last 30 days',
                },
                {
                  value: 'month',
                  label: 'This month',
                },
                {
                  value: 'all',
                  label: 'All time',
                },
              ]}
            />
            <Select
              value={cashier}
              onChange={(value) => {
                setCashier(value)
                setPage(1)
              }}
              placeholder="Everyone"
              options={cashiers}
            />
          </div>
          <div className="px-5 pt-4 pb-5">
            {list.length ? (
              <>
                <GroupedTable
                  columns={columns}
                  groups={groups}
                  rowKey={(p) => p.id}
                  rowClassName={(p) => (p.id === flashId ? 'bg-[#DCFCE7]!' : '')}
                />
                <Pagination
                  className="mt-4"
                  currentPage={current}
                  totalPages={pages}
                  totalItems={list.length}
                  itemsPerPage={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </>
            ) : (
              <EmptyState
                variant="no-results"
                title="No payments found"
                description="Try another method, date range or search."
              />
            )}
          </div>
        </section>

        {/* Record a payment */}
        <aside className="sticky top-5 max-[1280px]:static">
          <RecordForm
            invoices={invoices}
            payments={payments}
            initialInvoice={params.get('invoice') || ''}
            onRecorded={onRecorded}
          />
        </aside>
      </div>

      {receipt && (
        <Modal
          isOpen
          title="Payment Receipt"
          onClose={closeReceipt}
          footer={
            <>
              <LinkButton variant="secondary" className="mr-auto" to={paths.invoice(receipt.invoiceId)}>
                Open invoice
              </LinkButton>
              <Button variant="secondary" onClick={closeReceipt}>
                Close
              </Button>
              <Button icon={<Icon name="download" />} onClick={() => printArea(printRef.current)}>
                Print
              </Button>
            </>
          }
        >
          <div
            ref={printRef}
            className="p-6 border border-divider bg-white rounded-[10px] shadow-[0_8px_24px_rgba(15,23,42,0.08)] text-[12px] print:border-0 print:p-0 print:shadow-none"
          >
            <div className="flex justify-between gap-3 pb-4 border-b-2 border-primary">
              <div className="flex items-center gap-2.5">
                <div className="grid place-items-center size-[34px] rounded-[8px] bg-primary text-white shrink-0">
                  <Icon name="briefcase" className="size-5" />
                </div>
                <div>
                  <strong className="block text-[15px]">CuraClinic</strong>
                  <span className="text-muted text-[11px]">{CLINIC.branch}</span>
                </div>
              </div>
              <div className="text-right whitespace-nowrap">
                <h3 className="text-[18px] tracking-[0.08em] text-primary">RECEIPT</h3>
                <div className="text-muted">{receipt.id}</div>
              </div>
            </div>
            <div className="my-[18px] text-center">
              <div className="text-muted text-[12px]">Amount received</div>
              <div className="text-[26px] font-extrabold">{lkr(receipt.amount)}</div>
            </div>
            <div>
              <div className="flex justify-between gap-3 py-1.5 border-b [border-bottom-style:dashed] border-divider">
                <span className="first:text-muted last:font-semibold last:text-right">Received from</span>
                <span className="first:text-muted last:font-semibold last:text-right">
                  {invById(receipt.invoiceId)?.patientName || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b [border-bottom-style:dashed] border-divider">
                <span className="first:text-muted last:font-semibold last:text-right">For invoice</span>
                <span className="first:text-muted last:font-semibold last:text-right">{receipt.invoiceId}</span>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b [border-bottom-style:dashed] border-divider">
                <span className="first:text-muted last:font-semibold last:text-right">Date &amp; time</span>
                <span className="first:text-muted last:font-semibold last:text-right">
                  {formatStamp(`${receipt.date}T${receipt.time}`)}
                </span>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b [border-bottom-style:dashed] border-divider">
                <span className="first:text-muted last:font-semibold last:text-right">Method</span>
                <span className="first:text-muted last:font-semibold last:text-right">{receipt.method}</span>
              </div>
              {receipt.reference && (
                <div className="flex justify-between gap-3 py-1.5 border-b [border-bottom-style:dashed] border-divider">
                  <span className="first:text-muted last:font-semibold last:text-right">Reference</span>
                  <span className="first:text-muted last:font-semibold last:text-right">{receipt.reference}</span>
                </div>
              )}
              <div className="flex justify-between gap-3 py-1.5 border-b [border-bottom-style:dashed] border-divider">
                <span className="first:text-muted last:font-semibold last:text-right">Invoice balance after</span>
                <span className="first:text-muted last:font-semibold last:text-right">
                  {lkr(after[receipt.id] || 0)}
                </span>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b [border-bottom-style:dashed] border-divider">
                <span className="first:text-muted last:font-semibold last:text-right">Received by</span>
                <span className="first:text-muted last:font-semibold last:text-right">{receipt.receivedBy}</span>
              </div>
            </div>
            <div className="mt-4 text-center text-muted text-[11px]">
              Thank you · Please keep this receipt for your records
            </div>
          </div>
        </Modal>
      )}
    </ClinicPage>
  )
}

/* ---------- Record a payment ---------- */
function RecordForm({ invoices, payments, initialInvoice, onRecorded }) {
  const { user } = useAuth()
  const today = todayISO()
  const paidMap = paidByInvoice(payments)
  const balanceOf = (inv) => balanceDue(inv, paidMap[inv.id])

  // Overdue first, then the soonest due date
  const open = invoices
    .map((inv) => ({ inv, balance: balanceOf(inv), status: invoiceStatus(inv, paidMap[inv.id]) }))
    .filter((x) => x.balance > 0)
    .sort((a, b) =>
      (a.status === 'Overdue') === (b.status === 'Overdue')
        ? a.inv.dueDate.localeCompare(b.inv.dueDate)
        : a.status === 'Overdue'
          ? -1
          : 1,
    )

  const startInv = open.some((x) => x.inv.id === initialInvoice) ? initialInvoice : ''
  const [invId, setInvId] = useState(startInv)
  const [amt, setAmt] = useState(() => {
    const x = open.find((o) => o.inv.id === startInv)
    return x ? String(x.balance) : ''
  })
  const [method, setMethod] = useState('Cash')
  const [ref, setRef] = useState('')
  const [date, setDate] = useState(today)
  const [bad, setBad] = useState({})
  const clear = (k) => setBad((b) => ({ ...b, [k]: false }))

  // If the chosen invoice gets fully paid (e.g. in another tab), let it go
  const selected = open.find((x) => x.inv.id === invId)
  const inv = selected?.inv
  const bal = selected?.balance || 0
  const paidSoFar = inv ? paidMap[inv.id] || 0 : 0
  const half = Math.round(bal / 2 / 100) * 100
  const refInfo = PAYMENT_REF[method]
  const a = Number(amt) || 0

  const pick = (id) => {
    setInvId(id)
    clear('inv')
    clear('amt')
    const x = open.find((o) => o.inv.id === id)
    setAmt(x ? String(x.balance) : '')
    if (x && date < x.inv.date) setDate(today)
  }

  const submit = (e) => {
    e.preventDefault()
    const latest = loadData('payments') // latest, in case another window recorded one
    const freshBal = inv ? balanceDue(inv, paidByInvoice(latest)[inv.id]) : 0
    const n = Number(amt)
    const found = {
      inv: !inv || freshBal <= 0,
      amt: !!inv && (!isMoneyAmount(n) || n > freshBal),
      ref: refInfo.required && ref.trim().length < 3,
      date: !!inv && (!date || date < inv.date || date > today),
    }
    setBad(found)
    if (Object.values(found).some(Boolean)) return

    const p = {
      id: nextId(latest, 'PAY-', 5),
      invoiceId: inv.id,
      date,
      time: fromMinutes(nowMin()),
      amount: roundMoney(n),
      method,
      reference: ref.trim(),
      receivedBy: user?.name || 'Staff',
    }
    saveData('payments', [...latest, p])
    const left = roundMoney(freshBal - n)
    const settled = left <= 0
    showToast(
      settled ? `${p.id} saved · ${inv.id} is now fully paid` : `${p.id} saved · ${lkr(left)} still due on ${inv.id}`,
    )
    setRef('')
    if (settled) {
      setInvId('')
      setAmt('')
    } else setAmt(String(left))
    onRecorded(p)
  }

  return (
    <form className="border border-divider bg-white rounded-[10px]" noValidate onSubmit={submit}>
      <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
        <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
          <Icon name="plus" />
        </div>
        <div>
          <h2 className="text-[16px] leading-6 font-medium">Record a Payment</h2>
          <p className="text-[12px] text-muted">For invoices with a balance due</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-5 max-[640px]:p-3.5">
        <Select
          label="Invoice"
          required
          error={bad.inv && 'Please choose an invoice'}
          id="invSel"
          value={inv ? invId : ''}
          onChange={(value) => pick(value)}
          placeholder={open.length ? `Select an invoice (${open.length} unpaid)` : 'All invoices are fully paid'}
          options={open.map((x) => ({
            value: x.inv.id,
            label: `${x.inv.id} · ${x.inv.patientName} · ${lkr(x.balance, true)}${x.status === 'Overdue' ? ' · overdue' : ''}`,
          }))}
        />
        {inv && (
          <div className="px-3.5 py-3 border border-divider rounded-[6px] bg-app-background text-[13px]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-semibold">{inv.patientName}</span>
              <InvoiceStatusBadge status={selected.status} />
            </div>
            <div className="flex justify-between py-0.5 text-muted">
              <span>Invoice total</span>
              <strong className="text-body-text">{lkr(inv.total)}</strong>
            </div>
            <div className="flex justify-between py-0.5 text-muted">
              <span>Paid so far</span>
              <strong className="text-body-text">{lkr(paidSoFar)}</strong>
            </div>
            <div className="mt-2 mb-1.5 overflow-hidden h-1.5 rounded-full bg-divider">
              <div
                style={{ width: `${Math.round((paidSoFar / inv.total) * 100)}%` }}
                className="h-full bg-success rounded-full"
              />
            </div>
            <div className="flex justify-between py-0.5 text-muted">
              <span>Balance due</span>
              <strong className="text-danger">{lkr(bal)}</strong>
            </div>
            <div className="flex justify-between py-0.5 text-muted">
              <span>Due date</span>
              <span>{formatDate(inv.dueDate)}</span>
            </div>
          </div>
        )}

        <div>
          <InputField
            label="Amount (LKR)"
            required
            error={bad.amt && (inv ? `Enter an amount between 1 and ${lkr(bal)}` : 'Enter an amount up to the balance')}
            id="amt"
            autoFocus={Boolean(startInv)}
            type="number"
            min="1"
            step="50"
            max={bal || undefined}
            value={amt}
            onChange={(value) => {
              setAmt(value)
              clear('amt')
            }}
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {inv && (
              <button
                type="button"
                onClick={() => {
                  setAmt(String(bal))
                  clear('amt')
                }}
                className="px-2.5 border border-input-border h-7 rounded-full bg-white text-[12px]! font-semibold! text-muted cursor-pointer hover:border-primary hover:text-primary"
              >
                Full balance
              </button>
            )}
            {inv && half > 0 && half < bal && (
              <button
                type="button"
                onClick={() => {
                  setAmt(String(half))
                  clear('amt')
                }}
                className="px-2.5 border border-input-border h-7 rounded-full bg-white text-[12px]! font-semibold! text-muted cursor-pointer hover:border-primary hover:text-primary"
              >
                Half
              </button>
            )}
          </div>
        </div>
        <div role="group" aria-label="Payment method">
          <div className="mb-1.5 text-[13px] font-medium">
            Payment method <span className="text-danger">*</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                type="button"
                key={m}
                aria-pressed={m === method}
                className={`flex items-center justify-center gap-1.5 border h-10 rounded-[6px] font-semibold! text-[13px]! cursor-pointer ${m === method ? 'border-primary bg-[#EFF6FF] text-primary' : 'border-input-border bg-white text-muted hover:border-primary'}`}
                onClick={() => {
                  setMethod(m)
                  clear('ref')
                }}
              >
                <Icon name={METHOD_ICON[m]} className="size-[15px]" /> {m === 'Online Transfer' ? 'Online' : m}
              </button>
            ))}
          </div>
        </div>
        <InputField
          label={refInfo.label}
          required={refInfo.required}
          error={bad.ref && 'This reference is required'}
          helperText={refInfo.hint}
          id="ref"
          maxLength={40}
          placeholder={refInfo.ph}
          value={ref}
          onChange={(value) => {
            setRef(value)
            clear('ref')
          }}
        />
        <DatePicker
          label="Payment date"
          required
          error={bad.date && 'Pick a date between the invoice date and today'}
          id="payDate"
          min={inv?.date}
          max={today}
          value={date}
          onChange={(value) => {
            setDate(value)
            clear('date')
          }}
        />
        <Button className="w-full" icon={<Icon name="check" />} type="submit">
          {inv && a > 0
            ? `Record ${lkr(a, Number.isInteger(a))}${a >= bal ? ' · settles invoice' : ''}`
            : 'Record Payment'}
        </Button>
      </div>
    </form>
  )
}
