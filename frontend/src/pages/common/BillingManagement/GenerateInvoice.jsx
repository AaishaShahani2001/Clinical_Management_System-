/* Billing & Invoice Generation — Oshani
   ?appointment=APT-0001  bills that visit
   ?walkin=1              starts with a walk-in patient */

import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import DatePicker from '../../../components/common/DatePicker.jsx'
import InputField from '../../../components/common/InputField.jsx'
import { Modal } from '../../../components/common/Overlays.jsx'
import Select from '../../../components/common/Select.jsx'
import Textarea from '../../../components/common/Textarea.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import InvoiceStatusBadge from '../../../components/project-specific/InvoiceStatusBadge.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import {
  BILLING_SERVICES,
  PAYMENT_METHODS,
  PAYMENT_REF,
  PAYMENT_TERMS_DAYS,
  SERVICE_CHARGE,
  isMoneyAmount,
  lkr,
  money,
  roundMoney,
} from '../../../features/other-modules/billing.js'
import { CLINIC, loadData, nextId, saveData } from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import useAuth from '../../../hooks/useAuth.js'
import useBillingPaths from '../../../hooks/useBillingPaths.js'
import { addDays, formatDate, formatPhone, formatTime, fromMinutes, nowMin, todayISO } from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'
import './InvoicePaper.css'
import './GenerateInvoice.css'

const MAX_PRICE = 1000000
const DISCOUNT_RATES = { senior: 0.1, staff: 0.15 }
const DISCOUNT_NOTES = { senior: 'Senior citizen (10%)', staff: 'Clinic staff (15%)' }
const docName = (d) => (d ? `${d.title} ${d.fullName}` : '—')

let uid = 0
const consultItem = (d) => ({
  key: ++uid,
  kind: 'consult',
  description: `Consultation – ${docName(d)}`,
  qty: 1,
  price: d.fee,
})
const chargeItem = () => ({ key: ++uid, kind: 'charge', description: 'Service charge', qty: 1, price: SERVICE_CHARGE })

/* "Create Another" opens the same URL again: the key gives it a fresh form. */
export default function GenerateInvoice() {
  const location = useLocation()
  return <InvoiceForm key={location.key} />
}

function InvoiceForm() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const paths = useBillingPaths()
  const apptPaths = useAppointmentPaths()
  const [params] = useSearchParams()
  const today = todayISO()
  const year = today.slice(0, 4)

  const [doctors] = useState(() => loadData('doctors'))
  const [appointments] = useState(() => loadData('appointments'))
  const [invoices] = useState(() => {
    loadData('payments')
    return loadData('invoices')
  }) // makes sure sample payments exist
  const docById = (id) => doctors.find((d) => d.id === id)

  const billed = new Set(invoices.map((i) => i.appointmentId).filter(Boolean))
  const unbilled = appointments
    .filter((a) => a.status === 'Completed' && !billed.has(a.id))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))

  /* The visit asked for in the URL, and why it can't be billed (if so) */
  const wanted = params.get('appointment')
  const wantedAppt = wanted && appointments.find((a) => a.id === wanted)
  const wantedOk = wantedAppt && unbilled.some((a) => a.id === wanted)
  const wantedInv = wantedAppt && !wantedOk && invoices.find((i) => i.appointmentId === wanted)

  /* ---------- State ---------- */
  const [source, setSource] = useState(params.get('walkin') ? 'walkin' : 'appointment')
  const [apptId, setApptId] = useState(wantedOk ? wanted : '')
  const [walk, setWalk] = useState({ name: '', phone: '', doctor: '', date: today })
  const appt = appointments.find((x) => x.id === apptId)

  const visitFor = (src, aId, w) => {
    if (src === 'appointment') {
      const a = appointments.find((x) => x.id === aId)
      return a
        ? {
            appointmentId: a.id,
            patientName: a.patientName,
            patientId: a.patientId,
            phone: a.phone,
            age: a.age,
            doctorId: a.doctorId,
            date: a.date,
            time: a.time,
          }
        : null
    }
    return {
      appointmentId: null,
      patientName: w.name.trim(),
      patientId: 'Walk-in',
      phone: w.phone.trim(),
      age: null,
      doctorId: w.doctor,
      date: w.date || today,
      time: fromMinutes(nowMin()),
    }
  }
  const visit = visitFor(source, apptId, walk)
  const doctor = visit && docById(visit.doctorId)

  /* Fresh items for a visit: consultation fee + service charge; senior discount for 60+ */
  const startFor = (v) => {
    const d = v && docById(v.doctorId)
    return { items: [...(d ? [consultItem(d)] : []), chargeItem()], discountType: v && v.age >= 60 ? 'senior' : 'none' }
  }
  const [items, setItems] = useState(() => startFor(visitFor(source, apptId, walk)).items)
  const [discountType, setDiscountType] = useState(() => startFor(visitFor(source, apptId, walk)).discountType)
  const [customDiscount, setCustomDiscount] = useState('')
  const [discountReason, setDiscountReason] = useState('')
  const [addService, setAddService] = useState('')
  const [payNow, setPayNow] = useState(true)
  const [method, setMethod] = useState(PAYMENT_METHODS[0])
  const [amount, setAmount] = useState(null) // null = follow the total
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [bad, setBad] = useState({})
  const [itemBad, setItemBad] = useState({})
  const [itemsMsg, setItemsMsg] = useState('')
  const [done, setDone] = useState(null)

  const clear = (k) => setBad((b) => ({ ...b, [k]: false }))
  const resetFor = (v) => {
    const s = startFor(v)
    setItems(s.items)
    setDiscountType(s.discountType)
    setItemBad({})
    setItemsMsg('')
  }

  /* ---------- Totals ---------- */
  const subtotal = roundMoney(items.reduce((s, it) => s + Math.max(0, it.qty || 0) * Math.max(0, it.price || 0), 0))
  let discount = 0
  if (DISCOUNT_RATES[discountType]) discount = Math.round(subtotal * DISCOUNT_RATES[discountType])
  if (discountType === 'custom') discount = Math.min(subtotal, Math.max(0, roundMoney(customDiscount)))
  const total = roundMoney(subtotal - discount)
  // Keep "amount received" equal to the total until the cashier types their own amount
  const amountValue = amount === null ? total || '' : amount
  const paid = payNow ? Math.min(total, Math.max(0, roundMoney(amountValue))) : 0
  const balance = roundMoney(total - paid)
  const status = !payNow || paid <= 0 ? 'Unpaid' : paid >= total ? 'Paid' : 'Partially Paid'
  const refInfo = PAYMENT_REF[method]

  const invoiceNo = nextId(
    invoices.filter((i) => i.id.startsWith(`INV-${year}-`)),
    `INV-${year}-`,
    4,
  )

  /* ---------- Items ---------- */
  const editItem = (key, f, value) => {
    setItems((list) =>
      list.map((it) => (it.key === key ? { ...it, [f]: f === 'description' ? value : Number(value) } : it)),
    )
    setItemBad((b) => ({ ...b, [key]: { ...b[key], [f]: false } }))
    setItemsMsg('')
  }
  const addItem = () => {
    const v = addService
    if (!v) {
      document.getElementById('addService')?.focus()
      return
    }
    if (v === 'custom') {
      const it = { key: ++uid, kind: 'custom', description: '', qty: 1, price: 0 }
      setItems((list) => [...list, it])
      requestAnimationFrame(() => document.querySelector(`[data-desc="${it.key}"]`)?.focus())
    } else {
      const [name, price] = v.split('|')
      setItems((list) =>
        list.some((x) => x.description === name)
          ? list.map((x) => (x.description === name ? { ...x, qty: Math.min(20, x.qty + 1) } : x))
          : [...list, { key: ++uid, kind: 'service', description: name, qty: 1, price: Number(price) }],
      )
    }
    setAddService('')
  }

  const spec = doctor?.specialization
  // This doctor's own tests come first, then a custom item, then every other test
  const serviceOptions = (s) =>
    BILLING_SERVICES[s].map(([n, p]) => ({
      value: `${n}|${p}`,
      label: `${s}: ${n} — LKR ${p.toLocaleString('en-LK')}`,
    }))
  const addOptions = [
    ...(BILLING_SERVICES[spec] ? serviceOptions(spec) : []),
    { value: 'custom', label: '+ Custom item' },
    ...Object.keys(BILLING_SERVICES)
      .filter((s) => s !== spec)
      .flatMap(serviceOptions),
  ]

  /* ---------- Validate + save ---------- */
  const validate = () => {
    const found = {}
    if (source === 'appointment') found.visit = !apptId
    else {
      found.wName = walk.name.trim().length < 3
      found.wPhone = !/^07\d{8}$/.test(walk.phone.trim())
      found.wDoctor = !walk.doctor
      found.wDate = !walk.date || walk.date > today
    }
    let msg = ''
    if (!items.length) msg = 'Add at least one item'
    const flags = {}
    items.forEach((it) => {
      const f = {
        description: !it.description.trim(),
        qty: !Number.isInteger(it.qty) || it.qty < 1 || it.qty > 20,
        price: !(it.price >= 0) || it.price > MAX_PRICE,
      }
      flags[it.key] = f
      if (f.description) msg ||= 'Every item needs a description'
      else if (f.qty) msg ||= 'Quantity must be a whole number from 1 to 20'
      else if (f.price) msg ||= `Unit price must be between 0 and ${MAX_PRICE.toLocaleString('en-LK')}`
    })
    if (!msg && subtotal <= 0) msg = 'The invoice total must be more than zero'
    if (discountType === 'custom') {
      const amt = Number(customDiscount)
      found.custom = !isMoneyAmount(amt) || amt >= subtotal
      found.reason = discountReason.trim().length < 3
    }
    if (payNow) {
      const amt = Number(amountValue)
      found.amount = !isMoneyAmount(amt) || amt > total
      found.ref = refInfo.required && reference.trim().length < 3
    }
    setBad(found)
    setItemBad(flags)
    setItemsMsg(msg)
    return !msg && !Object.values(found).some(Boolean)
  }

  const submit = (e) => {
    e.preventDefault()
    if (!validate()) {
      requestAnimationFrame(() =>
        document
          .querySelector('.gi-form [aria-invalid="true"], .gi-form .error-text')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      )
      showToast('Please fix the highlighted fields', 'error')
      return
    }
    // Re-read saved data in case another tab billed this visit meanwhile
    const savedInvoices = loadData('invoices')
    const savedPayments = loadData('payments')
    if (visit.appointmentId && savedInvoices.some((i) => i.appointmentId === visit.appointmentId)) {
      showToast(`${visit.appointmentId} has just been billed in another window`, 'error')
      return
    }
    const time = fromMinutes(nowMin())
    const inv = {
      id: nextId(
        savedInvoices.filter((i) => i.id.startsWith(`INV-${year}-`)),
        `INV-${year}-`,
        4,
      ),
      appointmentId: visit.appointmentId,
      walkIn: !visit.appointmentId,
      patientName: visit.patientName,
      patientId: visit.patientId,
      phone: visit.phone,
      doctorId: visit.doctorId,
      date: today,
      time,
      visitDate: visit.date,
      dueDate: addDays(today, PAYMENT_TERMS_DAYS),
      items: items.map((it) => ({ description: it.description.trim(), qty: it.qty, price: it.price })),
      subtotal,
      discount,
      discountNote: discountType === 'custom' ? discountReason.trim() : DISCOUNT_NOTES[discountType] || '',
      total,
      notes: notes.trim(),
      createdBy: user?.name || 'Staff',
    }
    saveData('invoices', [...savedInvoices, inv])
    if (payNow && paid > 0) {
      saveData('payments', [
        ...savedPayments,
        {
          id: nextId(savedPayments, 'PAY-', 5),
          invoiceId: inv.id,
          date: today,
          time,
          amount: paid,
          method,
          reference: reference.trim(),
          receivedBy: user?.name || 'Staff',
        },
      ])
    }
    setDone({ inv, paid, status })
    showToast(`Invoice ${inv.id} created for ${inv.patientName}`, 'success')
  }

  return (
    <ClinicPage
      scope="page-generate-invoice"
      crumbs={[{ label: 'Billing & Payments', to: paths.home }, { label: 'Generate Invoice' }]}
      title="Generate Invoice"
      subtitle="Bill a completed visit or a walk-in patient, and record the payment."
    >
      <div className="gi-layout">
        <form className="gi-form" noValidate onSubmit={submit}>
          {/* 1. Patient & visit */}
          <section className="card">
            <div className="card-head">
              <div className="step-num">1</div>
              <div>
                <h2 className="card-title">Patient &amp; Visit</h2>
                <p className="card-sub">Who is this invoice for?</p>
              </div>
              <div className="seg" role="group" aria-label="Type of visit">
                {[
                  ['appointment', 'Completed appointment'],
                  ['walkin', 'Walk-in patient'],
                ].map(([k, label]) => (
                  <button
                    type="button"
                    key={k}
                    aria-pressed={source === k}
                    className={source === k ? 'active' : ''}
                    onClick={() => {
                      if (source !== k) {
                        setSource(k)
                        setBad({})
                        resetFor(visitFor(k, apptId, walk))
                      }
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="card-body">
              <div hidden={source !== 'appointment'}>
                {wantedAppt && !wantedOk && (
                  <div className="already">
                    <Icon name="alert" size={18} />
                    <div>
                      {wantedInv ? (
                        <>
                          {wanted} was already billed as <strong>{wantedInv.id}</strong>. Choose another visit below.
                        </>
                      ) : (
                        <>
                          {wanted} is <strong>{wantedAppt.status.toLowerCase()}</strong>. Only completed visits can be
                          billed.
                        </>
                      )}
                    </div>
                  </div>
                )}
                <Select
                  label="Completed visit"
                  required
                  error={bad.visit && 'Please choose a visit'}
                  helperText="Only completed appointments that have no invoice are listed."
                  id="visitSel"
                  value={apptId}
                  onChange={(value) => {
                    setApptId(value)
                    clear('visit')
                    resetFor(visitFor('appointment', value, walk))
                  }}
                  placeholder={
                    unbilled.length ? 'Select a completed visit' : 'No completed visits waiting for an invoice'
                  }
                  options={unbilled.map((a) => ({
                    value: a.id,
                    label: `${a.id} · ${a.patientName} — ${docName(docById(a.doctorId))} · ${formatDate(a.date)}, ${formatTime(a.time)}`,
                  }))}
                />
                {appt && (
                  <div className="visit-strip">
                    <div>
                      <div className="d-label">Patient</div>
                      <div className="d-value">{appt.patientName}</div>
                      <div className="sub">
                        {appt.patientId} · {appt.age} yrs
                      </div>
                    </div>
                    <div>
                      <div className="d-label">Doctor</div>
                      <div className="d-value">{docName(doctor)}</div>
                      <div className="sub">{doctor?.specialization || ''}</div>
                    </div>
                    <div>
                      <div className="d-label">Visit</div>
                      <div className="d-value">{formatDate(appt.date)}</div>
                      <div className="sub">
                        {formatTime(appt.time)} · {appt.type}
                      </div>
                    </div>
                    <div>
                      <div className="d-label">Reason</div>
                      <div className="d-value" title={appt.reason}>
                        {appt.reason}
                      </div>
                      <div className="sub">
                        <Link className="inv-link" to={apptPaths.details(appt.id)}>
                          View appointment
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid-2" hidden={source !== 'walkin'}>
                <InputField
                  label="Patient name"
                  required
                  error={bad.wName && "Enter the patient's full name"}
                  id="wName"
                  maxLength={60}
                  placeholder="e.g. Kamal Silva"

                  value={walk.name}
                  onChange={(value) => {
                    setWalk({ ...walk, name: value })
                    clear('wName')
                  }}
                />
                <InputField
                  label="Phone"
                  required
                  error={bad.wPhone && 'Enter a valid mobile number (07XXXXXXXX)'}
                  id="wPhone"
                  maxLength={10}
                  inputMode="numeric"
                  placeholder="07XXXXXXXX"
                  value={walk.phone}
                  onChange={(value) => {
                    setWalk({ ...walk, phone: value.replace(/\D/g, '').slice(0, 10) })
                    clear('wPhone')
                  }}
                />
                <Select
                  label="Doctor"
                  required
                  error={bad.wDoctor && 'Please choose a doctor'}
                  id="wDoctor"
                  value={walk.doctor}
                  onChange={(value) => {
                    setWalk({ ...walk, doctor: value })
                    clear('wDoctor')
                    // Swap only the consultation line, keep the rest
                    const d = docById(value)
                    setItems((list) => [...(d ? [consultItem(d)] : []), ...list.filter((x) => x.kind !== 'consult')])
                  }}
                  placeholder="Select a doctor"
                  options={doctors
                    .filter((d) => d.status === 'Active')
                    .map((d) => ({
                      value: d.id,
                      label: `${docName(d)} — ${d.specialization}`,
                    }))}
                />
                <DatePicker
                  label="Visit date"
                  required
                  error={bad.wDate && "The visit date can't be in the future"}
                  id="wDate"
                  max={today}
                  value={walk.date}
                  onChange={(value) => {
                    setWalk({ ...walk, date: value })
                    clear('wDate')
                  }}
                />
              </div>
            </div>
          </section>

          {/* 2. Services */}
          <section className="card">
            <div className="card-head">
              <div className="step-num">2</div>
              <div>
                <h2 className="card-title">Services &amp; Charges</h2>
                <p className="card-sub">The consultation fee and service charge are added for you</p>
              </div>
            </div>
            <div className="items-scroll">
              <table className="items-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th style={{ width: 80 }}>Qty</th>
                    <th style={{ width: 124 }}>Unit price (LKR)</th>
                    <th className="num" style={{ width: 104 }}>
                      Amount
                    </th>
                    <th style={{ width: 64 }} />
                  </tr>
                </thead>
                <tbody>
                  {items.length ? (
                    items.map((it) => {
                      const b = itemBad[it.key] || {}
                      return (
                        <tr key={it.key}>
                          <td>
                            <InputField
                              aria-label="Description"
                              error={b.description}
                              data-desc={it.key}
                              value={it.description}
                              maxLength={80}
                              placeholder="Item description"
                              onChange={(value) => editItem(it.key, 'description', value)}
                            />
                            {it.kind === 'consult' && <span className="item-tag">Doctor&apos;s consultation fee</span>}
                          </td>
                          <td>
                            <InputField
                              aria-label="Quantity"
                              error={b.qty}
                              type="number"
                              min="1"
                              max="20"
                              value={it.qty}
                              onChange={(value) => editItem(it.key, 'qty', value)}
                            />
                          </td>
                          <td>
                            <InputField
                              aria-label="Unit price"
                              error={b.price}
                              type="number"
                              min="0"
                              step="50"
                              value={it.price}
                              onChange={(value) => editItem(it.key, 'price', value)}
                            />
                          </td>
                          <td className="num">
                            <span className="amount">{money((it.qty || 0) * (it.price || 0))}</span>
                          </td>
                          <td>
                            <ActionButton
                              action="delete"
                              label={`Remove ${it.description || 'item'}`}
                              onClick={() => setItems((list) => list.filter((x) => x.key !== it.key))}
                            />
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="ip-empty" style={{ padding: '18px 22px' }}>
                        No items yet. Add a service below.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="add-row">
              <Select
                id="addService"
                aria-label="Add a test or procedure"
                className="add-select"
                placeholder="Add a test or procedure..."
                value={addService}
                onChange={setAddService}
                options={addOptions}
              />
              <Button variant="secondary" icon={<Icon name="plus" />} onClick={addItem}>
                Add
              </Button>
              {itemsMsg && <p className="error-text">{itemsMsg}</p>}
            </div>
          </section>

          {/* 3. Discount & payment */}
          <section className="card">
            <div className="card-head">
              <div className="step-num">3</div>
              <div>
                <h2 className="card-title">Discount &amp; Payment</h2>
                <p className="card-sub">Record money received now, or let the patient pay later</p>
              </div>
            </div>
            <div className="card-body">
              <div className="grid-2">
                <Select
                  label="Discount"
                  helperText={
                    visit && visit.age >= 60 && discountType !== 'senior'
                      ? `${visit.patientName} is ${visit.age}: eligible for the senior citizen discount.`
                      : ''
                  }
                  id="discountType"
                  value={discountType}
                  onChange={(value) => setDiscountType(value)}
                  options={[
                    {
                      value: 'none',
                      label: 'No discount',
                    },
                    {
                      value: 'senior',
                      label: 'Senior citizen (10%)',
                    },
                    {
                      value: 'staff',
                      label: 'Clinic staff (15%)',
                    },
                    {
                      value: 'custom',
                      label: 'Custom amount',
                    },
                  ]}
                />
                {discountType === 'custom' && (
                  <>
                    <InputField
                      label="Discount amount (LKR)"
                      required
                      error={bad.custom && 'Enter an amount between 1 and the subtotal'}
                      id="customDiscount"
                      type="number"
                      min="0"
                      step="50"
                      placeholder="0"
                      value={customDiscount}
                      onChange={(value) => {
                        setCustomDiscount(value)
                        clear('custom')
                      }}
                    />
                    <InputField
                      label="Discount reason"
                      required
                      error={bad.reason && 'Please give a reason for the custom discount'}
                      className="span-2"
                      id="discountReason"
                      maxLength={80}
                      placeholder="e.g. Approved by Dr. Perera"
                      value={discountReason}
                      onChange={(value) => {
                        setDiscountReason(value)
                        clear('reason')
                      }}
                    />
                  </>
                )}
              </div>

              <div className="pay-options">
                <label className={`pay-option ${payNow ? 'checked' : ''}`}>
                  <input type="radio" name="payWhen" value="now" checked={payNow} onChange={() => setPayNow(true)} />
                  <span>
                    <strong>Pay now</strong>
                    <span>Record the payment with this invoice</span>
                  </span>
                </label>
                <label className={`pay-option ${payNow ? '' : 'checked'}`}>
                  <input
                    type="radio"
                    name="payWhen"
                    value="later"
                    checked={!payNow}
                    onChange={() => setPayNow(false)}
                  />
                  <span>
                    <strong>Pay later</strong>
                    <span>
                      Due on {formatDate(addDays(today, PAYMENT_TERMS_DAYS))} ({PAYMENT_TERMS_DAYS} days)
                    </span>
                  </span>
                </label>
              </div>

              <div className="grid-3" hidden={!payNow}>
                <Select
                  label="Payment method"
                  required
                  id="method"
                  value={method}
                  onChange={(value) => {
                    setMethod(value)
                    clear('ref')
                  }}
                  options={PAYMENT_METHODS}
                />
                <InputField
                  label="Amount received (LKR)"
                  required
                  error={bad.amount && 'Enter an amount between 1 and the total'}
                  helperText="Less than the total makes it a part payment"
                  id="amount"
                  type="number"
                  min="0"
                  step="50"
                  value={amountValue}
                  onChange={(value) => {
                    setAmount(value)
                    clear('amount')
                  }}
                />
                <InputField
                  label={refInfo.label}
                  required={refInfo.required}
                  error={bad.ref && 'This reference is required'}
                  helperText={refInfo.hint}
                  id="reference"
                  maxLength={40}
                  placeholder={refInfo.ph}
                  value={reference}
                  onChange={(value) => {
                    setReference(value)
                    clear('ref')
                  }}
                />
              </div>

              <Textarea
                label="Invoice notes"
                id="notes"
                rows={2}
                maxLength={200}
                placeholder="Optional, printed on the invoice..."
                value={notes}
                onChange={(value) => setNotes(value)}
              />
            </div>
          </section>

          <div className="action-bar">
            <span className="action-total">
              Total <strong>{lkr(total)}</strong>
            </span>
            <LinkButton variant="secondary" to={paths.home}>
              Cancel
            </LinkButton>
            <Button icon={<Icon name="fileText" />} type="submit">
              Generate Invoice
            </Button>
          </div>
        </form>

        {/* Live preview */}
        <aside className="preview-col">
          <div className="preview-label">Live preview</div>
          <div className="invoice-paper print-area">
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
                <div className="ip-muted">{done ? done.inv.id : invoiceNo}</div>
              </div>
            </div>
            <div className="ip-grid">
              <div>
                <div className="ip-label">Bill to</div>
                <div className="ip-value">
                  {visit && visit.patientName ? visit.patientName : <span className="ip-empty">Patient</span>}
                </div>
                <div className="ip-muted">
                  {visit ? `${visit.patientId}${visit.phone ? ` · ${formatPhone(visit.phone)}` : ''}` : ''}
                </div>
              </div>
              <div>
                <div className="ip-label">Doctor</div>
                <div className="ip-value">{doctor ? docName(doctor) : <span className="ip-empty">Doctor</span>}</div>
                <div className="ip-muted">{doctor?.specialization || ''}</div>
              </div>
              <div>
                <div className="ip-label">Invoice date</div>
                <div className="ip-value">{formatDate(today)}</div>
              </div>
              <div>
                <div className="ip-label">Due date</div>
                <div className="ip-value">{formatDate(addDays(today, PAYMENT_TERMS_DAYS))}</div>
              </div>
            </div>
            <table className="ip-items">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="num">Qty</th>
                  <th className="num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.some((it) => it.description.trim() || it.price) ? (
                  items
                    .filter((it) => it.description.trim() || it.price)
                    .map((it) => (
                      <tr key={it.key}>
                        <td>{it.description || 'Untitled item'}</td>
                        <td className="num">{it.qty || 0}</td>
                        <td className="num">{money((it.qty || 0) * (it.price || 0))}</td>
                      </tr>
                    ))
                ) : (
                  <tr>
                    <td colSpan={3} className="ip-empty">
                      No items
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="ip-totals">
              <div>
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div>
                  <span>Discount</span>
                  <span>− {money(discount)}</span>
                </div>
              )}
              <div className="grand">
                <span>Total (LKR)</span>
                <span>{money(total)}</span>
              </div>
              <div>
                <span>Paid{payNow && paid ? ` · ${method}` : ''}</span>
                <span>{money(paid)}</span>
              </div>
              <div>
                <span>Balance due</span>
                <span className={balance ? 'bal' : ''}>{money(balance)}</span>
              </div>
            </div>
            <div className="ip-status">
              <span className="ip-muted">Status</span>
              <InvoiceStatusBadge status={status} />
            </div>
            {notes.trim() && <div className="ip-notes">{notes.trim()}</div>}
            <div className="ip-foot">Thank you for choosing CuraClinic · Prepared by {user?.name}</div>
          </div>
        </aside>
      </div>

      {/* Success popup */}
      {done && (
        <Modal
          isOpen
          title="Invoice created"
          onClose={() => navigate(paths.invoice(done.inv.id))}
          footer={
            <>
              <Button
                variant="secondary"
                className="mr-auto"
                icon={<Icon name="download" />}
                onClick={() => window.print()}
              >
                Print
              </Button>
              <Button variant="secondary" onClick={() => navigate(paths.create)}>
                Create Another
              </Button>
              <LinkButton to={paths.invoice(done.inv.id)}>View Invoice</LinkButton>
            </>
          }
        >
          <div className="done-body">
            <div className="done-icon">
              <Icon name="checkCircle" size={28} />
            </div>
            <h2>Invoice {done.inv.id} created</h2>
            <p className="card-sub">
              {done.inv.patientName} · {docName(docById(done.inv.doctorId))}
            </p>
            <div className="done-sum">
              <div>
                <div className="d-label">Total</div>
                <div className="d-value">{lkr(done.inv.total)}</div>
              </div>
              <div>
                <div className="d-label">Paid</div>
                <div className="d-value">{lkr(done.paid)}</div>
              </div>
              <div>
                <div className="d-label">Status</div>
                <div className="d-value">
                  <InvoiceStatusBadge status={done.status} />
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </ClinicPage>
  )
}
