/* Billing Counter (billing staff interface) — Oshani
   The cashier's counter: bill finished visits, take payments, and balance the cash drawer. */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import InputField from '../../../components/common/InputField.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import BillingModuleTabs from '../../../components/project-specific/BillingModuleTabs.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import KpiCard from '../../../components/project-specific/KpiCard.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import RecordPaymentModal from '../../../components/project-specific/RecordPaymentModal.jsx'
import {
  PAYMENT_METHODS,
  SERVICE_CHARGE,
  balanceDue,
  invoiceStatus,
  lkr,
  paidByInvoice,
} from '../../../features/other-modules/billing.js'
import { CLINIC, loadData } from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import useAuth from '../../../hooks/useAuth.js'
import useBillingPaths from '../../../hooks/useBillingPaths.js'
import { addDays, formatDate, formatPhone, formatTime, initials, todayISO } from '../../../utils/format.js'
import './BillingCounter.css'

const TABS = [
  { key: 'bill', label: 'To Bill' },
  { key: 'collect', label: 'To Collect' },
  { key: 'overdue', label: 'Overdue' },
]
const EMPTY = {
  bill: ['Nothing to bill', 'Every completed visit already has an invoice.'],
  collect: ['Nothing to collect', 'All recent invoices are fully paid.'],
  overdue: ['No overdue invoices', 'Great, every invoice was paid on time.'],
}
const sum = (list, f = (x) => x.amount) => list.reduce((s, x) => s + f(x), 0)
const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000)
const docName = (d) => (d ? `${d.title} ${d.fullName}` : 'Removed doctor')

function workLists(appointments, invoices, payments) {
  const billed = new Set(invoices.map((i) => i.appointmentId).filter(Boolean))
  const paid = paidByInvoice(payments)
  const open = invoices
    .map((inv) => ({
      inv,
      paid: paid[inv.id] || 0,
      balance: balanceDue(inv, paid[inv.id]),
      status: invoiceStatus(inv, paid[inv.id]),
    }))
    .filter((x) => x.balance > 0)
  return {
    bill: appointments
      .filter((a) => a.status === 'Completed' && !billed.has(a.id))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    collect: open
      .filter((x) => x.status !== 'Overdue')
      .sort((a, b) => (b.inv.date + b.inv.time).localeCompare(a.inv.date + a.inv.time)),
    overdue: open.filter((x) => x.status === 'Overdue').sort((a, b) => a.inv.dueDate.localeCompare(b.inv.dueDate)),
  }
}

export default function BillingCounter() {
  const { user } = useAuth()
  const me = user?.name || 'Staff'
  const paths = useBillingPaths()
  const apptPaths = useAppointmentPaths()
  const today = todayISO()
  const FLOAT_KEY = `cc_float_${today}`
  const [doctors] = useState(() => loadData('doctors'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const [invoices, setInvoices] = useState(() => loadData('invoices'))
  const [payments, setPayments] = useState(() => loadData('payments'))
  // Open on "To Collect" when nothing is waiting to be billed
  const [tab, setTab] = useState(() => (workLists(appointments, invoices, payments).bill.length ? 'bill' : 'collect'))
  const [search, setSearch] = useState('')
  const [flashId, setFlashId] = useState(null)
  const [payInv, setPayInv] = useState(null)
  const [float, setFloat] = useState(() => localStorage.getItem(FLOAT_KEY) ?? '5000')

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

  const docById = (id) => doctors.find((d) => d.id === id)
  const when = (iso) => (iso === today ? 'Today' : iso === addDays(today, -1) ? 'Yesterday' : formatDate(iso))
  /* Rough invoice amount for a visit that has not been billed yet */
  const estimate = (a) => {
    const d = docById(a.doctorId)
    return (d ? d.fee : 0) + SERVICE_CHARGE
  }

  const w = workLists(appointments, invoices, payments)
  const q = search.trim().toLowerCase()
  const matches = (x) => {
    if (!q) return true
    const o = x.inv || x
    return [o.patientName, o.patientId, o.phone, o.id, x.inv ? x.inv.appointmentId : ''].some((s) =>
      String(s || '')
        .toLowerCase()
        .includes(q),
    )
  }
  const list = w[tab].filter(matches)

  /* KPIs + shift */
  const mine = payments
    .filter((p) => p.date === today && p.receivedBy === me)
    .sort((a, b) => (b.time + b.id).localeCompare(a.time + a.id))
  const issued = invoices.filter((i) => i.date === today)
  const outstanding = sum([...w.collect, ...w.overdue], (x) => x.balance)
  const cash = sum(mine.filter((p) => p.method === 'Cash'))
  const floatNum = Math.max(0, Number(float) || 0)

  return (
    <ClinicPage
      scope="page-billing-counter"
      crumbs={[{ label: 'Billing & Payments', to: paths.home }, { label: 'Billing Counter' }]}
      title="Billing Counter"
      subtitle={`${me} · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
      actions={
        <>
          <LinkButton variant="secondary" icon={<Icon name="list" />} to={paths.payments}>
            All Payments
          </LinkButton>
          <LinkButton icon={<Icon name="plus" />} to={paths.walkIn}>
            Walk-in Invoice
          </LinkButton>
        </>
      }
    >
      <BillingModuleTabs />

      <section className="kpi-grid">
        <KpiCard
          cls="green"
          icon="checkCircle"
          label="My Collections"
          value={lkr(sum(mine), true)}
          note={`${mine.length} receipt${mine.length === 1 ? '' : 's'} today`}
        />
        <KpiCard
          cls="blue"
          icon="fileText"
          label="Invoices Today"
          value={issued.length}
          note={`${lkr(
            sum(issued, (i) => i.total),
            true,
          )} billed`}
        />
        <KpiCard
          cls="amber"
          icon="clock"
          label="Waiting to Bill"
          value={w.bill.length}
          note={w.bill.length ? `${w.bill.filter((a) => a.date === today).length} from today` : 'All visits billed'}
        />
        <KpiCard
          cls="red"
          icon="alert"
          label="Outstanding"
          value={lkr(outstanding, true)}
          note={`${w.overdue.length} overdue invoice${w.overdue.length === 1 ? '' : 's'}`}
        />
      </section>

      <div className="bs-layout">
        {/* Work list */}
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Counter Work List</h2>
              <p className="card-sub">Bill finished visits and collect what is owed</p>
            </div>
            <SearchBar
              label="Patient, ID, phone or invoice"
              className="work-search"
              placeholder="Patient, ID, phone or invoice..."
              value={search}
              onChange={(value) => setSearch(value)}
            />
          </div>
          <div className="w-tabs" role="tablist">
            {TABS.map((t) => {
              const n = w[t.key].filter(matches).length
              return (
                <button
                  type="button"
                  key={t.key}
                  className={`w-tab ${tab === t.key ? 'active' : ''}`}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                >
                  {t.label} <span className={`cnt ${t.key === 'overdue' && n ? 'red' : ''}`}>{n}</span>
                </button>
              )
            })}
          </div>
          <ul className="work">
            {!list.length && (
              <li className="work-empty">
                <strong>{q ? 'No matches' : EMPTY[tab][0]}</strong>
                {q ? 'Try another name, ID or phone number.' : EMPTY[tab][1]}
              </li>
            )}
            {tab === 'bill'
              ? list.map((a) => (
                  <li key={a.id} className="w-item">
                    <div className="w-who">
                      <div className="avatar">{initials(a.patientName)}</div>
                      <div className="min-w-0">
                        <div className="w-name">{a.patientName}</div>
                        <div className="w-meta">
                          {docName(docById(a.doctorId))} · {a.type}
                        </div>
                        <div className="w-meta">
                          {when(a.date)}, {formatTime(a.time)} · <Link to={apptPaths.details(a.id)}>{a.id}</Link>
                        </div>
                      </div>
                    </div>
                    <div className="w-amount">
                      <strong>≈ {lkr(estimate(a), true)}</strong>
                      <span>Fee + service charge</span>
                    </div>
                    <div className="w-actions">
                      <LinkButton size="sm" icon={<Icon name="fileText" />} to={paths.billVisit(a.id)}>
                        Create Invoice
                      </LinkButton>
                    </div>
                  </li>
                ))
              : list.map((x) => {
                  const late = daysBetween(x.inv.dueDate, today)
                  return (
                    <li key={x.inv.id} className={`w-item ${flashId === x.inv.id ? 'new' : ''}`}>
                      <div className="w-who">
                        <div className="avatar">{initials(x.inv.patientName)}</div>
                        <div className="min-w-0">
                          <div className="w-name">{x.inv.patientName}</div>
                          <div className="w-meta">
                            <Link to={paths.invoice(x.inv.id)}>{x.inv.id}</Link> · issued {when(x.inv.date)} ·{' '}
                            {x.status === 'Overdue' ? (
                              <span className="late">
                                Overdue by {late} day{late === 1 ? '' : 's'}
                              </span>
                            ) : (
                              `Due ${when(x.inv.dueDate)}`
                            )}
                          </div>
                          <div className="w-meta">
                            {x.inv.patientId}
                            {x.inv.phone ? ` · ${formatPhone(x.inv.phone)}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className={`w-amount ${x.status === 'Overdue' ? 'due' : ''}`}>
                        <strong>{lkr(x.balance, true)}</strong>
                        <span>{x.paid ? `of ${lkr(x.inv.total, true)}` : 'Nothing paid yet'}</span>
                      </div>
                      <div className="w-actions">
                        <Button className="compact" icon={<Icon name="check" />} onClick={() => setPayInv(x.inv)}>
                          Take Payment
                        </Button>
                      </div>
                    </li>
                  )
                })}
          </ul>
          <div className="work-foot">
            {tab === 'bill' ? (
              <>
                <span>
                  {list.length} visit{list.length === 1 ? '' : 's'} waiting for an invoice
                </span>
                <strong>≈ {lkr(sum(list, estimate), true)}</strong>
              </>
            ) : (
              <>
                <span>
                  {list.length} invoice{list.length === 1 ? '' : 's'}
                </span>
                <strong>
                  {lkr(
                    sum(list, (x) => x.balance),
                    true,
                  )}{' '}
                  to collect
                </strong>
              </>
            )}
          </div>
        </section>

        <aside className="bs-side">
          {/* Shift summary */}
          <section className="card shift-card print-area">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="user" />
              </div>
              <div>
                <h2 className="card-title">My Shift Today</h2>
                <p className="card-sub">
                  {me} · {CLINIC.branch}
                </p>
              </div>
            </div>
            <div className="card-body">
              <div className="shift-total">
                <span>Collected by me</span>
                <strong>{lkr(sum(mine))}</strong>
              </div>
              <ul className="by-method">
                {PAYMENT_METHODS.map((m) => {
                  const ps = mine.filter((p) => p.method === m)
                  return (
                    <li key={m}>
                      <span>
                        {m}
                        <em>× {ps.length}</em>
                      </span>
                      <strong>{lkr(sum(ps))}</strong>
                    </li>
                  )
                })}
              </ul>
              <div className="drawer">
                <div className="drawer-row">
                  <span>Opening cash float</span>
                  <InputField
                    id="float"
                    aria-label="Opening cash float"
                    type="number"
                    min="0"
                    step="500"
                    value={float}
                    onChange={(value) => {
                      setFloat(value)
                      localStorage.setItem(FLOAT_KEY, Math.max(0, Number(value) || 0))
                    }}
                  />
                </div>
                <div className="drawer-row">
                  <span>+ Cash received</span>
                  <span>{lkr(cash)}</span>
                </div>
                <div className="drawer-row total">
                  <span>Expected cash in drawer</span>
                  <strong>{lkr(floatNum + cash)}</strong>
                </div>
              </div>
              <Button
                variant="secondary"
                className="w-full no-print"
                icon={<Icon name="download" />}
                onClick={() => window.print()}
              >
                Print Shift Summary
              </Button>
            </div>
          </section>

          {/* My receipts */}
          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="receipt" />
              </div>
              <div>
                <h2 className="card-title">My Receipts Today</h2>
                <p className="card-sub">
                  {mine.length
                    ? `${mine.length} receipt${mine.length === 1 ? '' : 's'} · ${lkr(sum(mine), true)}`
                    : 'None yet'}
                </p>
              </div>
            </div>
            <ul className="receipts">
              {mine.length ? (
                <>
                  {mine.slice(0, 6).map((p) => {
                    const inv = invoices.find((i) => i.id === p.invoiceId)
                    return (
                      <li key={p.id}>
                        <div className="r-main">
                          <strong>{inv ? inv.patientName : p.invoiceId}</strong>
                          <span>
                            {p.id} · {formatTime(p.time)}
                          </span>
                        </div>
                        <div className="r-amt">
                          {lkr(p.amount, true)}
                          <span>{p.method}</span>
                        </div>
                      </li>
                    )
                  })}
                  {mine.length > 6 && (
                    <li className="r-more">
                      <Link to={paths.payments}>See all {mine.length} receipts</Link>
                    </li>
                  )}
                </>
              ) : (
                <li className="r-empty">Payments you take today will show here.</li>
              )}
            </ul>
          </section>
        </aside>
      </div>

      {payInv && (
        <RecordPaymentModal
          invoice={payInv}
          onClose={() => setPayInv(null)}
          onSaved={() => {
            setPayments(loadData('payments'))
            setFlashId(payInv.id)
          }}
        />
      )}
    </ClinicPage>
  )
}
