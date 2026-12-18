/* Billing Counter (billing staff interface) — Oshani
   The cashier's counter: bill finished visits, take payments, and balance the cash drawer. */

import { useEffect, useRef, useState } from 'react'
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
import { printArea } from '../../../utils/printArea.js'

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
  const printRef = useRef(null)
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

      <section className="grid grid-cols-4 gap-4 mb-5 max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1">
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

      <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-5 max-[1100px]:grid-cols-1">
        {/* Work list */}
        <section className="border border-divider bg-white rounded-[10px]">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-divider">
            <div>
              <h2 className="text-[16px] leading-6 font-medium">Counter Work List</h2>
              <p className="text-[12px] text-muted">Bill finished visits and collect what is owed</p>
            </div>
            <SearchBar
              label="Patient, ID, phone or invoice"
              className="w-[230px]!"
              placeholder="Patient, ID, phone or invoice..."
              value={search}
              onChange={(value) => setSearch(value)}
            />
          </div>
          <div className="flex gap-1 px-3 border-b border-divider" role="tablist">
            {TABS.map((t) => {
              const n = w[t.key].filter(matches).length
              return (
                <button
                  type="button"
                  key={t.key}
                  className={`flex items-center gap-2 px-3 border-b-2 h-[46px] font-semibold! cursor-pointer whitespace-nowrap ${tab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-body-text'}`}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}{' '}
                  <span
                    className={`grid place-items-center px-[7px] min-w-[22px] h-5 rounded-full text-[11px] ${tab === t.key ? (t.key === 'overdue' && n ? 'bg-danger-light text-danger' : 'bg-[#EFF6FF] text-primary') : t.key === 'overdue' && n ? 'bg-danger-light text-danger' : 'bg-table-header text-muted'}`}
                  >
                    {n}
                  </span>
                </button>
              )
            })}
          </div>
          <ul className="max-h-160 overflow-y-auto">
            {!list.length && (
              <li className="px-5 py-12 text-center text-muted">
                <strong className="block mb-1 text-body-text text-[15px]">{q ? 'No matches' : EMPTY[tab][0]}</strong>
                {q ? 'Try another name, ID or phone number.' : EMPTY[tab][1]}
              </li>
            )}
            {tab === 'bill'
              ? list.map((a) => (
                  <li
                    key={a.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 px-[18px] py-3.5 border-b border-divider last:border-b-0 max-[640px]:grid-cols-[minmax(0,1fr)_auto]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="grid place-items-center size-[38px] overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[13px] shrink-0">
                        {initials(a.patientName)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{a.patientName}</div>
                        <div className="truncate text-[12px] text-muted">
                          {docName(docById(a.doctorId))} · {a.type}
                        </div>
                        <div className="truncate text-[12px] text-muted">
                          {when(a.date)}, {formatTime(a.time)} ·{' '}
                          <Link to={apptPaths.details(a.id)} className="text-primary font-semibold hover:underline">
                            {a.id}
                          </Link>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <strong className="block text-[15px] whitespace-nowrap tabular-nums">
                        ≈ {lkr(estimate(a), true)}
                      </strong>
                      <span className="text-[12px] text-muted whitespace-nowrap">Fee + service charge</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <LinkButton size="sm" icon={<Icon name="fileText" />} to={paths.billVisit(a.id)}>
                        Create Invoice
                      </LinkButton>
                    </div>
                  </li>
                ))
              : list.map((x) => {
                  const late = daysBetween(x.inv.dueDate, today)
                  return (
                    <li
                      key={x.inv.id}
                      className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 px-[18px] py-3.5 border-b border-divider last:border-b-0 max-[640px]:grid-cols-[minmax(0,1fr)_auto] ${flashId === x.inv.id ? 'bg-[#DCFCE7]' : ''}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="grid place-items-center size-[38px] overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[13px] shrink-0">
                          {initials(x.inv.patientName)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{x.inv.patientName}</div>
                          <div className="truncate text-[12px] text-muted">
                            <Link to={paths.invoice(x.inv.id)} className="text-primary font-semibold hover:underline">
                              {x.inv.id}
                            </Link>{' '}
                            · issued {when(x.inv.date)} ·{' '}
                            {x.status === 'Overdue' ? (
                              <span className="text-danger font-semibold">
                                Overdue by {late} day{late === 1 ? '' : 's'}
                              </span>
                            ) : (
                              `Due ${when(x.inv.dueDate)}`
                            )}
                          </div>
                          <div className="truncate text-[12px] text-muted">
                            {x.inv.patientId}
                            {x.inv.phone ? ` · ${formatPhone(x.inv.phone)}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <strong
                          className={`block text-[15px] whitespace-nowrap tabular-nums ${x.status === 'Overdue' ? 'text-danger' : ''}`}
                        >
                          {lkr(x.balance, true)}
                        </strong>
                        <span className="text-[12px] text-muted whitespace-nowrap">
                          {x.paid ? `of ${lkr(x.inv.total, true)}` : 'Nothing paid yet'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          className="px-2.5! py-0! h-8! text-[13px]!"
                          icon={<Icon name="check" />}
                          onClick={() => setPayInv(x.inv)}
                        >
                          Take Payment
                        </Button>
                      </div>
                    </li>
                  )
                })}
          </ul>
          <div className="flex justify-between px-[18px] py-3 border-t border-divider text-[13px] text-muted">
            {tab === 'bill' ? (
              <>
                <span>
                  {list.length} visit{list.length === 1 ? '' : 's'} waiting for an invoice
                </span>
                <strong className="text-body-text">≈ {lkr(sum(list, estimate), true)}</strong>
              </>
            ) : (
              <>
                <span>
                  {list.length} invoice{list.length === 1 ? '' : 's'}
                </span>
                <strong className="text-body-text">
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

        <aside className="flex flex-col gap-5 min-w-0">
          {/* Shift summary */}
          <section
            ref={printRef}
            className="border border-divider bg-white rounded-[10px] print:border-0 print:p-0 print:shadow-none"
          >
            <div
              ref={printRef}
              className="flex flex-nowrap items-center justify-start gap-3 px-5 py-4 border-b border-divider"
            >
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="user" />
              </div>
              <div>
                <h2 className="text-[16px] leading-6 font-medium">My Shift Today</h2>
                <p className="text-[12px] text-muted">
                  {me} · {CLINIC.branch}
                </p>
              </div>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <div className="flex items-baseline justify-between pb-3.5 border-b border-divider">
                <span className="text-muted text-[13px]">Collected by me</span>
                <strong className="text-[22px]">{lkr(sum(mine))}</strong>
              </div>
              <ul className="py-2.5">
                {PAYMENT_METHODS.map((m) => {
                  const ps = mine.filter((p) => p.method === m)
                  return (
                    <li key={m} className="flex justify-between gap-2 py-1.5 text-[13px]">
                      <span className="first:text-muted">
                        {m}
                        <em className="ml-1 not-italic text-muted">× {ps.length}</em>
                      </span>
                      <strong className="tabular-nums">{lkr(sum(ps))}</strong>
                    </li>
                  )
                })}
              </ul>
              <div className="p-3 mb-3.5 border border-divider rounded-[6px] bg-app-background">
                <div className="flex items-center justify-between gap-2.5 py-1 text-[13px] text-muted">
                  <span className="last:whitespace-nowrap">Opening cash float</span>
                  <InputField
                    id="float"
                    className="w-[110px]"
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
                <div className="flex items-center justify-between gap-2.5 py-1 text-[13px] text-muted">
                  <span className="last:whitespace-nowrap">+ Cash received</span>
                  <span className="last:whitespace-nowrap">{lkr(cash)}</span>
                </div>
                <div className="flex items-center justify-between gap-2.5 pt-2.5 pb-1 mt-1.5 border-t [border-top-style:dashed] border-input-border text-[13px] text-body-text font-semibold">
                  <span className="last:whitespace-nowrap">Expected cash in drawer</span>
                  <strong className="text-[16px] whitespace-nowrap">{lkr(floatNum + cash)}</strong>
                </div>
              </div>
              <Button
                variant="secondary"
                className="w-full print:hidden"
                icon={<Icon name="download" />}
                onClick={() => printArea(printRef.current)}
              >
                Print Shift Summary
              </Button>
            </div>
          </section>

          {/* My receipts */}
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex flex-nowrap items-center justify-start gap-3 px-5 py-4 border-b border-divider">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="receipt" />
              </div>
              <div>
                <h2 className="text-[16px] leading-6 font-medium">My Receipts Today</h2>
                <p className="text-[12px] text-muted">
                  {mine.length
                    ? `${mine.length} receipt${mine.length === 1 ? '' : 's'} · ${lkr(sum(mine), true)}`
                    : 'None yet'}
                </p>
              </div>
            </div>
            <ul>
              {mine.length ? (
                <>
                  {mine.slice(0, 6).map((p) => {
                    const inv = invoices.find((i) => i.id === p.invoiceId)
                    return (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2.5 px-4 py-[11px] border-t border-divider text-[13px] first:border-t-0"
                      >
                        <div className="min-w-0">
                          <strong className="block truncate">{inv ? inv.patientName : p.invoiceId}</strong>
                          <span className="text-[12px] text-muted">
                            {p.id} · {formatTime(p.time)}
                          </span>
                        </div>
                        <div className="text-right whitespace-nowrap font-bold">
                          {lkr(p.amount, true)}
                          <span className="block text-[11px] text-muted font-medium">{p.method}</span>
                        </div>
                      </li>
                    )
                  })}
                  {mine.length > 6 && (
                    <li className="flex items-center justify-center gap-2.5 px-4 py-[11px] border-t border-divider text-[13px] first:border-t-0">
                      <Link to={paths.payments} className="text-primary font-semibold">
                        See all {mine.length} receipts
                      </Link>
                    </li>
                  )}
                </>
              ) : (
                <li className="flex items-center justify-center gap-2.5 px-4 py-6 border-t border-divider text-[13px] text-muted first:border-t-0">
                  Payments you take today will show here.
                </li>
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
