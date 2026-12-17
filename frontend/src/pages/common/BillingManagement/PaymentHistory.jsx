/* Payment Recording & Payment History — Oshani
   Open with ?invoice=INV-2026-0001 to start recording a payment for that invoice. */

import { useEffect, useState } from 'react'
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
import { showToast } from '../../../utils/showToast.jsx'
import './InvoicePaper.css'
import './PaymentHistory.css'

const PAGE_SIZE = 10
const METHOD_ICON = { Cash: 'receipt', Card: 'check', 'Online Transfer': 'rotate', Insurance: 'shield' }
const sum = (list) => list.reduce((s, p) => s + p.amount, 0)
const byTime = (a, b) => (a.date + a.time + a.id).localeCompare(b.date + b.time + b.id)

export default function PaymentHistory() {
  const paths = useBillingPaths()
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
          <div className="rc-id">{p.id}</div>
          <div className="sub">{formatTime(p.time)}</div>
        </>
      ),
    },
    {
      key: 'invoice',
      label: 'INVOICE / PATIENT',
      render: (p) => (
        <>
          <Link className="inv-link" to={paths.invoice(p.invoiceId)}>
            {p.invoiceId}
          </Link>
          <div className="sub">{invById(p.invoiceId)?.patientName || 'Removed invoice'}</div>
        </>
      ),
    },
    {
      key: 'method',
      label: 'METHOD',
      render: (p) => (
        <>
          <div className="method">
            <Icon name={METHOD_ICON[p.method] || 'receipt'} size={15} /> {p.method}
          </div>
          <div className="ref" title={p.reference}>
            {p.reference || '—'}
          </div>
        </>
      ),
    },
    { key: 'by', label: 'RECEIVED BY', cellClassName: 'wrap-cell', render: (p) => p.receivedBy },
    {
      key: 'amount',
      label: 'AMOUNT',
      align: 'right',
      render: (p) => (
        <>
          <div className="money">{lkr(p.amount)}</div>
          <div className="sub">
            {after[p.id] ? `${lkr(after[p.id], true)} left` : <span className="settled">✓ Settled</span>}
          </div>
        </>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (p) => (
        <div className="row-actions">
          <ActionButton action="view" label={`Receipt ${p.id}`} onClick={() => setReceiptId(p.id)} />
        </div>
      ),
    },
  ]

  const receipt = receiptId && payments.find((x) => x.id === receiptId)

  return (
    <ClinicPage
      scope="page-payment-history"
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

      <section className="kpi-grid">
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

      <div className="ph-layout">
        {/* History */}
        <section className="card">
          <div className="method-tabs" role="tablist" aria-label="Filter by payment method">
            {[['', 'All methods'], ...PAYMENT_METHODS.map((m) => [m, m])].map(([key, name]) => {
              const ps = key ? base.filter((p) => p.method === key) : base
              return (
                <button
                  type="button"
                  key={name}
                  className={`m-tab ${method === key ? 'active' : ''}`}
                  role="tab"
                  aria-selected={method === key}
                  onClick={() => {
                    setMethod(key)
                    setPage(1)
                  }}
                >
                  <span className="t-name">{name}</span>
                  <span className="t-sum">
                    {ps.length} · {lkr(sum(ps), true)}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="filters">
            <SearchBar
              label="Search receipt, invoice, patient or reference"
              className="toolbar-search"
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
          <div className="table-body">
            {list.length ? (
              <>
                <GroupedTable
                  columns={columns}
                  groups={groups}
                  rowKey={(p) => p.id}
                  rowClassName={(p) => (p.id === flashId ? 'new' : '')}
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
        <aside className="rec-col">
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
              <Button icon={<Icon name="download" />} onClick={() => window.print()}>
                Print
              </Button>
            </>
          }
        >
          <div className="invoice-paper print-area">
            <div className="ip-head">
              <div className="ip-brand">
                <div className="ip-logo">
                  <Icon name="briefcase" />
                </div>
                <div>
                  <strong>CuraClinic</strong>
                  <span>{CLINIC.branch}</span>
                </div>
              </div>
              <div className="ip-title">
                <h3>RECEIPT</h3>
                <div className="ip-muted">{receipt.id}</div>
              </div>
            </div>
            <div className="rcp-amount">
              <div className="l">Amount received</div>
              <div className="v">{lkr(receipt.amount)}</div>
            </div>
            <div className="rcp-rows">
              <div>
                <span>Received from</span>
                <span>{invById(receipt.invoiceId)?.patientName || '—'}</span>
              </div>
              <div>
                <span>For invoice</span>
                <span>{receipt.invoiceId}</span>
              </div>
              <div>
                <span>Date &amp; time</span>
                <span>{formatStamp(`${receipt.date}T${receipt.time}`)}</span>
              </div>
              <div>
                <span>Method</span>
                <span>{receipt.method}</span>
              </div>
              {receipt.reference && (
                <div>
                  <span>Reference</span>
                  <span>{receipt.reference}</span>
                </div>
              )}
              <div>
                <span>Invoice balance after</span>
                <span>{lkr(after[receipt.id] || 0)}</span>
              </div>
              <div>
                <span>Received by</span>
                <span>{receipt.receivedBy}</span>
              </div>
            </div>
            <div className="ip-foot">Thank you · Please keep this receipt for your records</div>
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
    <form className="card rec-card" noValidate onSubmit={submit}>
      <div className="card-head">
        <div className="card-head-icon">
          <Icon name="plus" />
        </div>
        <div>
          <h2 className="card-title">Record a Payment</h2>
          <p className="card-sub">For invoices with a balance due</p>
        </div>
      </div>
      <div className="card-body">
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
          <div className="inv-box">
            <div className="top">
              <span className="who">{inv.patientName}</span>
              <InvoiceStatusBadge status={selected.status} />
            </div>
            <div className="row">
              <span>Invoice total</span>
              <strong>{lkr(inv.total)}</strong>
            </div>
            <div className="row">
              <span>Paid so far</span>
              <strong>{lkr(paidSoFar)}</strong>
            </div>
            <div className="bar">
              <div style={{ width: `${Math.round((paidSoFar / inv.total) * 100)}%` }} />
            </div>
            <div className="row bal">
              <span>Balance due</span>
              <strong>{lkr(bal)}</strong>
            </div>
            <div className="row">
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
          <div className="quick">
            {inv && (
              <button
                type="button"
                onClick={() => {
                  setAmt(String(bal))
                  clear('amt')
                }}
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
              >
                Half
              </button>
            )}
          </div>
        </div>
        <div role="group" aria-label="Payment method">
          <div className="pick-label">
            Payment method <span className="req">*</span>
          </div>
          <div className="method-pick">
            {PAYMENT_METHODS.map((m) => (
              <button
                type="button"
                key={m}
                aria-pressed={m === method}
                className={m === method ? 'active' : ''}
                onClick={() => {
                  setMethod(m)
                  clear('ref')
                }}
              >
                <Icon name={METHOD_ICON[m]} /> {m === 'Online Transfer' ? 'Online' : m}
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
          {inv && a > 0 ? `Record ${lkr(a, Number.isInteger(a))}${a >= bal ? ' · settles invoice' : ''}` : 'Record Payment'}
        </Button>
      </div>
    </form>
  )
}
