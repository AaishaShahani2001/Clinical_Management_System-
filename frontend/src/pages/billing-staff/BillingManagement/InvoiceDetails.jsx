/* Invoice Details & Payment Status — Oshani
   Add ?pay=1 to open the "Record Payment" popup straight away. */

import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import InvoiceStatusBadge from '../../../components/project-specific/InvoiceStatusBadge.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import RecordPaymentModal from '../../../components/project-specific/RecordPaymentModal.jsx'
import {
  INVOICE_STATUS,
  PAYMENT_TERMS_DAYS,
  balanceDue,
  invoiceStatus,
  lkr,
  money,
  roundMoney,
} from '../../../features/other-modules/billing.js'
import { CLINIC, loadData } from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import useBillingPaths from '../../../hooks/useBillingPaths.js'
import { addDays, formatDate, formatPhone, formatStamp, todayISO } from '../../../utils/format.js'
import { printArea } from '../../../utils/printArea.js'

const dueTone = { late: 'text-danger font-semibold', soon: 'text-[#B45309] font-semibold', '': 'text-muted' }

const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000)
const methodIcon = (m) => (m === 'Cash' ? 'receipt' : m === 'Insurance' ? 'shield' : 'check')

export default function InvoiceDetails() {
  const { invoiceId } = useParams()
  const [params] = useSearchParams()
  const paths = useBillingPaths()
  const [invoices] = useState(() => loadData('invoices'))
  const inv = invoices.find((i) => i.id === invoiceId)

  if (!inv) {
    return (
      <ClinicPage
        crumbs={[{ label: 'Billing & Payments', to: paths.home }, { label: 'Invoice' }]}
        title="Invoice Details"
      >
        <EmptyState
          variant="no-results"
          title={`Invoice "${invoiceId}" was not found`}
          description="Check the invoice number, or find it in the Billing Overview."
          action={
            <LinkButton icon={<Icon name="arrowLeft" />} to={paths.home}>
              Back to Billing Overview
            </LinkButton>
          }
        />
      </ClinicPage>
    )
  }
  return <InvoiceView key={inv.id} inv={inv} openPay={params.get('pay') === '1'} />
}

function InvoiceView({ inv, openPay }) {
  const printRef = useRef(null)
  const paths = useBillingPaths()
  const apptPaths = useAppointmentPaths()
  const [doctors] = useState(() => loadData('doctors'))
  const [payments, setPayments] = useState(() => loadData('payments'))
  const [flashId, setFlashId] = useState(null)
  const today = todayISO()

  const pays = payments
    .filter((p) => p.invoiceId === inv.id)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const paid = roundMoney(pays.reduce((s, p) => s + p.amount, 0))
  const balance = balanceDue(inv, paid)
  const status = invoiceStatus(inv, paid)
  const [paying, setPaying] = useState(() => openPay && balance > 0)

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'cc_payments') setPayments(loadData('payments'))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const doctor = doctors.find((d) => d.id === inv.doctorId)
  const docName = doctor ? `${doctor.title} ${doctor.fullName}` : 'Removed doctor'

  /* Payment status */
  const pct = inv.total ? Math.round((paid / inv.total) * 100) : 0
  const left = daysBetween(today, inv.dueDate)
  let dueSub = `${left} day${left === 1 ? '' : 's'} left`
  let dueCls = left <= 2 ? 'soon' : ''
  if (balance === 0) {
    dueSub = 'Settled'
    dueCls = ''
  } else if (left < 0) {
    dueSub = `Overdue by ${-left} day${left === -1 ? '' : 's'}`
    dueCls = 'late'
  } else if (left === 0) dueSub = 'Due today'
  const last = pays[pays.length - 1]

  /* Activity */
  const ev = [
    {
      at: `${inv.date}T${inv.time}`,
      name: 'Invoice created',
      note: inv.createdBy ? `by ${inv.createdBy}` : '',
      color: '#2563eb',
    },
  ]
  let running = 0
  let overdueAdded = false
  pays.forEach((p) => {
    // Did it become overdue before this payment?
    if (!overdueAdded && p.date > inv.dueDate && running < inv.total) {
      ev.push({
        at: `${addDays(inv.dueDate, 1)}T00:00`,
        name: 'Became overdue',
        note: `${lkr(inv.total - running)} unpaid`,
        color: INVOICE_STATUS.Overdue.color,
        dateOnly: true,
      })
      overdueAdded = true
    }
    running = roundMoney(running + p.amount)
    const full = running >= inv.total
    ev.push({
      at: `${p.date}T${p.time}`,
      name: full ? 'Fully paid' : 'Part payment received',
      note: `${lkr(p.amount)} by ${p.method}`,
      color: full ? INVOICE_STATUS.Paid.color : INVOICE_STATUS['Partially Paid'].color,
    })
  })
  if (!overdueAdded && status === 'Overdue') {
    ev.push({
      at: `${addDays(inv.dueDate, 1)}T00:00`,
      name: 'Became overdue',
      note: `${lkr(balance)} unpaid`,
      color: INVOICE_STATUS.Overdue.color,
      dateOnly: true,
    })
  }
  ev.reverse()

  const apptUrl = inv.appointmentId ? apptPaths.details(inv.appointmentId) : null

  return (
    <ClinicPage
      crumbs={[
        { label: 'Billing & Payments', to: paths.home },
        { label: 'Billing History', to: paths.history },
        { label: inv.id },
      ]}
      title={
        <span className="flex flex-wrap items-center gap-3">
          Invoice {inv.id} <InvoiceStatusBadge status={status} />
        </span>
      }
      subtitle={`Issued ${formatStamp(`${inv.date}T${inv.time}`)}${inv.createdBy ? ` by ${inv.createdBy}` : ''}`}
      actions={
        <>
          {apptUrl && (
            <LinkButton variant="secondary" icon={<Icon name="calendar" />} to={apptUrl}>
              View Appointment
            </LinkButton>
          )}
          <Button variant="secondary" icon={<Icon name="download" />} onClick={() => printArea(printRef.current)}>
            Print
          </Button>
          {balance > 0 && (
            <Button icon={<Icon name="plus" />} onClick={() => setPaying(true)}>
              Record Payment
            </Button>
          )}
        </>
      }
    >
      {/* Payment status */}
      <section className="grid grid-cols-[1.4fr_repeat(4,1fr)] mb-5 border border-divider bg-white rounded-[10px] max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1">
        <div className="px-[22px] py-5 min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:first:col-span-2 max-[1280px]:nth-[2]:border-l-0 max-[1280px]:nth-[4]:border-l-0 max-[1280px]:nth-[n+2]:border-t max-[1280px]:nth-[n+2]:border-t-divider max-[640px]:first:col-auto">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] text-muted">Payment progress</span>
            <strong className="text-[20px]">{pct}%</strong>
          </div>
          <div className="mt-3 mb-2 overflow-hidden h-2.5 rounded-full bg-table-header">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${status === 'Overdue' ? 'bg-danger' : status === 'Paid' ? 'bg-success' : 'bg-[#B45309]'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-0.5 text-[12px] text-muted">
            {lkr(paid)} of {lkr(inv.total)} paid
          </div>
        </div>
        <div className="px-[22px] py-5 min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:first:col-span-2 max-[1280px]:nth-[2]:border-l-0 max-[1280px]:nth-[4]:border-l-0 max-[1280px]:nth-[n+2]:border-t max-[1280px]:nth-[n+2]:border-t-divider max-[640px]:first:col-auto">
          <div className="text-[12px] text-muted">Invoice total</div>
          <div className="mt-1 text-[20px] font-bold whitespace-nowrap tabular-nums">{lkr(inv.total)}</div>
          <div className="mt-0.5 text-[12px] text-muted">
            {inv.items.length} item{inv.items.length === 1 ? '' : 's'}
            {inv.discount ? ' · discount applied' : ''}
          </div>
        </div>
        <div className="px-[22px] py-5 min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:first:col-span-2 max-[1280px]:nth-[2]:border-l-0 max-[1280px]:nth-[4]:border-l-0 max-[1280px]:nth-[n+2]:border-t max-[1280px]:nth-[n+2]:border-t-divider max-[640px]:first:col-auto">
          <div className="text-[12px] text-muted">Amount paid</div>
          <div
            className={`mt-1 text-[20px] font-bold whitespace-nowrap tabular-nums ${balance === 0 ? 'text-success' : ''}`}
          >
            {lkr(paid)}
          </div>
          <div className="mt-0.5 text-[12px] text-muted">
            {last ? `Last on ${formatDate(last.date)}` : 'No payments yet'}
          </div>
        </div>
        <div className="px-[22px] py-5 min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:first:col-span-2 max-[1280px]:nth-[2]:border-l-0 max-[1280px]:nth-[4]:border-l-0 max-[1280px]:nth-[n+2]:border-t max-[1280px]:nth-[n+2]:border-t-divider max-[640px]:first:col-auto">
          <div className="text-[12px] text-muted">Balance due</div>
          <div className={`mt-1 text-[20px] font-bold whitespace-nowrap tabular-nums ${balance ? 'text-danger' : ''}`}>
            {lkr(balance)}
          </div>
          <div className="mt-0.5 text-[12px] text-muted">{balance ? 'To be collected' : 'Nothing to pay'}</div>
        </div>
        <div className="px-[22px] py-5 min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:first:col-span-2 max-[1280px]:nth-[2]:border-l-0 max-[1280px]:nth-[4]:border-l-0 max-[1280px]:nth-[n+2]:border-t max-[1280px]:nth-[n+2]:border-t-divider max-[640px]:first:col-auto">
          <div className="text-[12px] text-muted">Due date</div>
          <div className="mt-1 text-[20px] font-bold whitespace-nowrap tabular-nums">{formatDate(inv.dueDate)}</div>
          <div className={`mt-0.5 text-[12px] ${dueTone[dueCls]}`}>{dueSub}</div>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-5 max-[1280px]:grid-cols-1">
        {/* Invoice document */}
        <div
          ref={printRef}
          className="px-10 py-9 border border-divider bg-white rounded-[10px] shadow-none text-[13px] max-[640px]:p-5 print:border-0 print:p-0 print:shadow-none"
        >
          <div className="flex justify-between gap-3 pb-4 border-b-2 border-primary">
            <div className="flex items-center gap-2.5">
              <div className="grid place-items-center size-[34px] rounded-[8px] bg-primary text-white shrink-0">
                <Icon name="briefcase" className="size-5" />
              </div>
              <div>
                <strong className="block text-[15px]">CuraClinic</strong>
                <span className="text-muted text-[11px]">
                  {CLINIC.branch} · {CLINIC.unit}
                </span>
              </div>
            </div>
            <div className="text-right whitespace-nowrap">
              <h3 className="text-[24px] tracking-[0.08em] text-primary">INVOICE</h3>
              <div className="text-muted">{inv.id}</div>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3 my-[22px] max-[640px]:grid-cols-2">
            <div>
              <div className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-muted">Bill to</div>
              <div className="font-semibold text-[14px]">{inv.patientName}</div>
              <div className="text-muted">
                {inv.patientId}
                {inv.phone && (
                  <>
                    <br />
                    {formatPhone(inv.phone)}
                  </>
                )}
              </div>
            </div>
            <div>
              <div className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-muted">Doctor</div>
              <div className="font-semibold text-[14px]">{docName}</div>
              <div className="text-muted">{doctor?.specialization || ''}</div>
            </div>
            <div>
              <div className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-muted">Invoice date</div>
              <div className="font-semibold text-[14px]">{formatDate(inv.date)}</div>
              <div className="text-muted">Visit {formatDate(inv.visitDate || inv.date)}</div>
            </div>
            <div>
              <div className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-muted">Due date</div>
              <div className="font-semibold text-[14px]">{formatDate(inv.dueDate)}</div>
              <div className="text-muted">{PAYMENT_TERMS_DAYS}-day terms</div>
            </div>
          </div>
          <table className="w-full">
            <thead>
              <tr>
                <th className="py-[9px] border-b border-divider text-left text-[10px] uppercase tracking-[0.05em] text-muted">
                  Description
                </th>
                <th className="py-[9px] border-b border-divider text-right text-[10px] uppercase tracking-[0.05em] text-muted whitespace-nowrap">
                  Qty
                </th>
                <th className="py-[9px] border-b border-divider text-right text-[10px] uppercase tracking-[0.05em] text-muted whitespace-nowrap">
                  Unit price
                </th>
                <th className="py-[9px] border-b border-divider text-right text-[10px] uppercase tracking-[0.05em] text-muted whitespace-nowrap">
                  Amount (LKR)
                </th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((it, i) => (
                <tr key={i}>
                  <td className="py-[11px] border-b border-divider tabular-nums align-top">{it.description}</td>
                  <td className="py-[11px] border-b border-divider tabular-nums text-right align-top whitespace-nowrap">
                    {it.qty}
                  </td>
                  <td className="py-[11px] border-b border-divider tabular-nums text-right align-top whitespace-nowrap">
                    {money(it.price)}
                  </td>
                  <td className="py-[11px] border-b border-divider tabular-nums text-right align-top whitespace-nowrap">
                    {money(it.qty * it.price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 ml-auto w-70">
            <div className="flex justify-between gap-3 py-[3px]">
              <span>Subtotal</span>
              <span>{money(inv.subtotal)}</span>
            </div>
            {inv.discount > 0 && (
              <div className="flex justify-between gap-3 py-[3px]">
                <span>Discount{inv.discountNote ? ` · ${inv.discountNote}` : ''}</span>
                <span>− {money(inv.discount)}</span>
              </div>
            )}
            <div className="flex justify-between gap-3 pt-[7px] pb-[3px] mt-1 border-t border-divider text-[14px] font-bold">
              <span>Total (LKR)</span>
              <span>{money(inv.total)}</span>
            </div>
            {pays.map((p) => (
              <div key={p.id} className="flex justify-between gap-3 py-[3px] text-muted">
                <span>
                  Paid {formatDate(p.date)} · {p.method}
                </span>
                <span>− {money(p.amount)}</span>
              </div>
            ))}
            <div className="flex justify-between gap-3 pt-[7px] pb-[3px] mt-1 border-t border-divider text-[14px] font-bold">
              <span>Balance due</span>
              <span className={balance ? 'font-bold text-danger' : ''}>{money(balance)}</span>
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 mt-3.5 border-t [border-top-style:dashed] border-input-border">
            <span className="text-muted">Payment status</span>
            {status === 'Paid' ? (
              <span
                className="inline-block px-3 py-1 border-2 border-current rounded-[6px] font-extrabold tracking-[0.12em] text-[13px] -rotate-4"
                style={{ color: INVOICE_STATUS.Paid.color }}
              >
                PAID
              </span>
            ) : (
              <InvoiceStatusBadge status={status} />
            )}
          </div>
          {inv.notes && <div className="px-2.5 py-2 mt-3 bg-app-background rounded-[6px] text-muted">{inv.notes}</div>}
          <div className="mt-4 text-center text-muted text-[11px]">
            Thank you for choosing CuraClinic · This is a computer-generated invoice
          </div>
        </div>

        <aside className="flex flex-col gap-5 min-w-0">
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="receipt" />
              </div>
              <div>
                <h2 className="text-[16px] leading-6 font-medium">Payment History</h2>
                <p className="text-[12px] text-muted">
                  {pays.length
                    ? `${pays.length} payment${pays.length === 1 ? '' : 's'} received`
                    : 'Nothing received yet'}
                </p>
              </div>
            </div>
            <ul>
              {pays.length ? (
                [...pays].reverse().map((p) => (
                  <li
                    key={p.id}
                    className={`flex items-start gap-3 px-5 py-3.5 not-first:border-t not-first:border-t-divider ${p.id === flashId ? 'bg-[#DCFCE7]' : ''}`}
                  >
                    <div className="grid place-items-center size-[34px] rounded-[6px] bg-[#DCFCE7] text-success shrink-0">
                      <Icon name={methodIcon(p.method)} size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold">{lkr(p.amount)}</div>
                      <div className="mt-0.5 text-[12px] text-muted">
                        {p.method} · {formatStamp(`${p.date}T${p.time}`)}
                      </div>
                      <div className="mt-0.5 text-[12px] text-muted wrap-break-word">
                        {p.reference ? `${p.reference} · ` : ''}Received by {p.receivedBy}
                      </div>
                    </div>
                    <span className="text-[11px] text-muted font-semibold whitespace-nowrap">{p.id}</span>
                  </li>
                ))
              ) : (
                <li className="flex items-start justify-center gap-3 px-5 py-[26px] text-muted text-[13px] text-center not-first:border-t not-first:border-t-divider">
                  No payments recorded for this invoice.
                </li>
              )}
            </ul>
          </section>

          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="clock" />
              </div>
              <h2 className="text-[16px] leading-6 font-medium">Activity</h2>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <ol>
                {ev.map((e) => (
                  <li
                    key={`${e.at}-${e.name}`}
                    className="relative flex gap-3 pb-4 last:pb-0 before:absolute before:left-[5px] before:top-3.5 before:bottom-0 before:w-0.5 before:bg-divider last:before:hidden"
                  >
                    <span
                      className="relative size-3 mt-[3px] rounded-full shrink-0 z-1 shadow-[0_0_0_3px_#fff]"
                      style={{ background: e.color }}
                    />
                    <div>
                      <div className="font-semibold text-[13px]">{e.name}</div>
                      <div className="mt-0.5 text-[12px] text-muted">
                        {e.note ? `${e.note} · ` : ''}
                        {e.dateOnly ? formatDate(e.at.slice(0, 10)) : formatStamp(e.at)}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="user" />
              </div>
              <h2 className="text-[16px] leading-6 font-medium">Patient &amp; Visit</h2>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                <div className="col-span-2">
                  <dt className="text-[12px] text-muted">Patient</dt>
                  <dd className="mt-[3px] font-medium wrap-break-word">{inv.patientName}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-muted">Patient ID</dt>
                  <dd className="mt-[3px] font-medium wrap-break-word">{inv.patientId}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-muted">Phone</dt>
                  <dd className="mt-[3px] font-medium wrap-break-word">{inv.phone ? formatPhone(inv.phone) : '—'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[12px] text-muted">Doctor</dt>
                  <dd className="mt-[3px] font-medium wrap-break-word">{docName}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-muted">Visit date</dt>
                  <dd className="mt-[3px] font-medium wrap-break-word">{formatDate(inv.visitDate || inv.date)}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-muted">Visit type</dt>
                  <dd className="mt-[3px] font-medium wrap-break-word">{inv.walkIn ? 'Walk-in' : 'Appointment'}</dd>
                </div>
                {apptUrl && (
                  <div className="col-span-2">
                    <dd className="mt-[3px] font-medium wrap-break-word">
                      <Link
                        className="inline-flex items-center gap-1 text-primary font-semibold text-[13px] hover:underline"
                        to={apptUrl}
                      >
                        Appointment {inv.appointmentId} <Icon name="chevronRight" size={14} />
                      </Link>
                    </dd>
                  </div>
                )}
                {inv.patientId !== 'Walk-in' && (
                  <div className="col-span-2">
                    <dd className="mt-[3px] font-medium wrap-break-word">
                      <Link
                        className="inline-flex items-center gap-1 text-primary font-semibold text-[13px] hover:underline"
                        to={paths.patientBills(inv.patientId)}
                      >
                        All bills for this patient <Icon name="chevronRight" size={14} />
                      </Link>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </section>
        </aside>
      </div>

      {paying && (
        <RecordPaymentModal
          invoice={inv}
          onClose={() => setPaying(false)}
          onSaved={(p) => {
            setPayments(loadData('payments'))
            setFlashId(p.id)
          }}
        />
      )}
    </ClinicPage>
  )
}
