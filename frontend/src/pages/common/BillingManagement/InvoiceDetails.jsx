/* Invoice Details & Payment Status — Oshani
   Add ?pay=1 to open the "Record Payment" popup straight away. */

import { useEffect, useState } from 'react'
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
import './InvoicePaper.css'
import './InvoiceDetails.css'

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
        scope="page-invoice-details"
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
      scope="page-invoice-details"
      crumbs={[
        { label: 'Billing & Payments', to: paths.home },
        { label: 'Billing History', to: paths.history },
        { label: inv.id },
      ]}
      title={
        <span className="title-row">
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
          <Button variant="secondary" icon={<Icon name="download" />} onClick={() => window.print()}>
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
      <section className="card status-card">
        <div>
          <div className="progress-top">
            <span className="sc-label">Payment progress</span>
            <strong>{pct}%</strong>
          </div>
          <div className="progress">
            <div
              className={`progress-bar ${status === 'Overdue' ? 'late' : status === 'Paid' ? '' : 'part'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="sc-sub">
            {lkr(paid)} of {lkr(inv.total)} paid
          </div>
        </div>
        <div>
          <div className="sc-label">Invoice total</div>
          <div className="sc-value">{lkr(inv.total)}</div>
          <div className="sc-sub">
            {inv.items.length} item{inv.items.length === 1 ? '' : 's'}
            {inv.discount ? ' · discount applied' : ''}
          </div>
        </div>
        <div>
          <div className="sc-label">Amount paid</div>
          <div className={`sc-value ${balance === 0 ? 'ok' : ''}`}>{lkr(paid)}</div>
          <div className="sc-sub">{last ? `Last on ${formatDate(last.date)}` : 'No payments yet'}</div>
        </div>
        <div>
          <div className="sc-label">Balance due</div>
          <div className={`sc-value ${balance ? 'due' : ''}`}>{lkr(balance)}</div>
          <div className="sc-sub">{balance ? 'To be collected' : 'Nothing to pay'}</div>
        </div>
        <div>
          <div className="sc-label">Due date</div>
          <div className="sc-value">{formatDate(inv.dueDate)}</div>
          <div className={`sc-sub ${dueCls}`}>{dueSub}</div>
        </div>
      </section>

      <div className="id-layout">
        {/* Invoice document */}
        <div className="invoice-paper big print-area">
          <div className="ip-head">
            <div className="ip-brand">
              <div className="ip-logo">
                <Icon name="briefcase" />
              </div>
              <div>
                <strong>CuraClinic</strong>
                <span>
                  {CLINIC.branch} · {CLINIC.unit}
                </span>
              </div>
            </div>
            <div className="ip-title">
              <h3>INVOICE</h3>
              <div className="ip-muted">{inv.id}</div>
            </div>
          </div>
          <div className="ip-grid">
            <div>
              <div className="ip-label">Bill to</div>
              <div className="ip-value">{inv.patientName}</div>
              <div className="ip-muted">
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
              <div className="ip-label">Doctor</div>
              <div className="ip-value">{docName}</div>
              <div className="ip-muted">{doctor?.specialization || ''}</div>
            </div>
            <div>
              <div className="ip-label">Invoice date</div>
              <div className="ip-value">{formatDate(inv.date)}</div>
              <div className="ip-muted">Visit {formatDate(inv.visitDate || inv.date)}</div>
            </div>
            <div>
              <div className="ip-label">Due date</div>
              <div className="ip-value">{formatDate(inv.dueDate)}</div>
              <div className="ip-muted">{PAYMENT_TERMS_DAYS}-day terms</div>
            </div>
          </div>
          <table className="ip-items">
            <thead>
              <tr>
                <th>Description</th>
                <th className="num">Qty</th>
                <th className="num">Unit price</th>
                <th className="num">Amount (LKR)</th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((it, i) => (
                <tr key={i}>
                  <td>{it.description}</td>
                  <td className="num">{it.qty}</td>
                  <td className="num">{money(it.price)}</td>
                  <td className="num">{money(it.qty * it.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ip-totals">
            <div>
              <span>Subtotal</span>
              <span>{money(inv.subtotal)}</span>
            </div>
            {inv.discount > 0 && (
              <div>
                <span>Discount{inv.discountNote ? ` · ${inv.discountNote}` : ''}</span>
                <span>− {money(inv.discount)}</span>
              </div>
            )}
            <div className="grand">
              <span>Total (LKR)</span>
              <span>{money(inv.total)}</span>
            </div>
            {pays.map((p) => (
              <div key={p.id} className="ip-muted">
                <span>
                  Paid {formatDate(p.date)} · {p.method}
                </span>
                <span>− {money(p.amount)}</span>
              </div>
            ))}
            <div className="grand">
              <span>Balance due</span>
              <span className={balance ? 'bal' : ''}>{money(balance)}</span>
            </div>
          </div>
          <div className="ip-status">
            <span className="ip-muted">Payment status</span>
            {status === 'Paid' ? (
              <span className="paid-stamp" style={{ color: INVOICE_STATUS.Paid.color }}>
                PAID
              </span>
            ) : (
              <InvoiceStatusBadge status={status} />
            )}
          </div>
          {inv.notes && <div className="ip-notes">{inv.notes}</div>}
          <div className="ip-foot">Thank you for choosing CuraClinic · This is a computer-generated invoice</div>
        </div>

        <aside className="id-side">
          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="receipt" />
              </div>
              <div>
                <h2 className="card-title">Payment History</h2>
                <p className="card-sub">
                  {pays.length
                    ? `${pays.length} payment${pays.length === 1 ? '' : 's'} received`
                    : 'Nothing received yet'}
                </p>
              </div>
            </div>
            <ul className="pay-list">
              {pays.length ? (
                [...pays].reverse().map((p) => (
                  <li key={p.id} className={p.id === flashId ? 'new-pay' : ''}>
                    <div className="pay-icon">
                      <Icon name={methodIcon(p.method)} size={16} />
                    </div>
                    <div className="pay-main">
                      <div className="pay-amount">{lkr(p.amount)}</div>
                      <div className="pay-sub">
                        {p.method} · {formatStamp(`${p.date}T${p.time}`)}
                      </div>
                      <div className="pay-ref">
                        {p.reference ? `${p.reference} · ` : ''}Received by {p.receivedBy}
                      </div>
                    </div>
                    <span className="pay-id">{p.id}</span>
                  </li>
                ))
              ) : (
                <li className="pay-empty">No payments recorded for this invoice.</li>
              )}
            </ul>
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="clock" />
              </div>
              <h2 className="card-title">Activity</h2>
            </div>
            <div className="card-body">
              <ol className="activity">
                {ev.map((e) => (
                  <li key={`${e.at}-${e.name}`}>
                    <span className="a-dot" style={{ background: e.color }} />
                    <div>
                      <div className="a-name">{e.name}</div>
                      <div className="a-time">
                        {e.note ? `${e.note} · ` : ''}
                        {e.dateOnly ? formatDate(e.at.slice(0, 10)) : formatStamp(e.at)}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="user" />
              </div>
              <h2 className="card-title">Patient &amp; Visit</h2>
            </div>
            <div className="card-body">
              <dl className="info-list">
                <div className="full">
                  <dt>Patient</dt>
                  <dd>{inv.patientName}</dd>
                </div>
                <div>
                  <dt>Patient ID</dt>
                  <dd>{inv.patientId}</dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{inv.phone ? formatPhone(inv.phone) : '—'}</dd>
                </div>
                <div className="full">
                  <dt>Doctor</dt>
                  <dd>{docName}</dd>
                </div>
                <div>
                  <dt>Visit date</dt>
                  <dd>{formatDate(inv.visitDate || inv.date)}</dd>
                </div>
                <div>
                  <dt>Visit type</dt>
                  <dd>{inv.walkIn ? 'Walk-in' : 'Appointment'}</dd>
                </div>
                {apptUrl && (
                  <div className="full">
                    <dd>
                      <Link className="link" to={apptUrl}>
                        Appointment {inv.appointmentId} <Icon name="chevronRight" size={14} />
                      </Link>
                    </dd>
                  </div>
                )}
                {inv.patientId !== 'Walk-in' && (
                  <div className="full">
                    <dd>
                      <Link className="link" to={paths.patientBills(inv.patientId)}>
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
