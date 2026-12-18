/* Billing helpers and seed invoices/payments used for clinic financial summaries.

   An invoice holds its line items and totals. Payments are stored separately and point
   to an invoice, so an invoice can be paid in parts. The status is worked out from them:
   Paid · Partially Paid · Unpaid · Overdue (not fully paid after the due date). */

import { addDays, dayKey, fromMinutes, todayISO, toMinutes } from '../../utils/format.js'

export const PAYMENT_METHODS = ['Cash', 'Card', 'Online Transfer', 'Insurance']
export const SERVICE_CHARGE = 350 // clinic service charge added to every invoice
export const PAYMENT_TERMS_DAYS = 7

export const INVOICE_STATUS = {
  Paid: { color: '#15803d' },
  'Partially Paid': { color: '#b45309' },
  Unpaid: { color: '#1d4ed8' },
  Overdue: { color: '#b91c1c' },
}
export const INVOICE_STATUSES = Object.keys(INVOICE_STATUS)

/* What the "reference" field means for each payment method. */
export const PAYMENT_REF = {
  Cash: { label: 'Receipt / note', hint: 'Optional', required: false, ph: 'Optional' },
  Card: { label: 'Card (last 4 digits)', hint: 'From the card machine slip', required: true, ph: 'e.g. 4821' },
  'Online Transfer': {
    label: 'Transaction ID',
    hint: 'From the bank transfer',
    required: true,
    ph: 'e.g. TRX582910',
  },
  Insurance: {
    label: 'Insurance claim no.',
    hint: 'Provider and claim number',
    required: true,
    ph: 'e.g. AIA claim 48211',
  },
}

/* Tests and procedures that can be added to an invoice, per specialization. */
export const BILLING_SERVICES = {
  Cardiology: [
    ['ECG', 1500],
    ['Echocardiogram', 6500],
  ],
  Pediatrics: [
    ['Vaccination', 2200],
    ['Nebulization', 900],
  ],
  Neurology: [['Nerve conduction study', 5500]],
  Dermatology: [
    ['Skin biopsy', 4800],
    ['Cryotherapy', 2600],
  ],
  Orthopedics: [
    ['X-Ray', 3000],
    ['Wound dressing', 800],
  ],
  'Gynecology & Obstetrics': [['Ultrasound scan', 4500]],
  'General Medicine': [
    ['Full blood count', 1800],
    ['Lipid profile', 2400],
  ],
  ENT: [['Audiogram', 3200]],
}

/* "LKR 3,500.00" (or "LKR 3,500" with short = true) */
export function lkr(n, short) {
  const digits = short ? 0 : 2
  return `LKR ${Number(n || 0).toLocaleString('en-LK', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

/* "3,500.00", for tables and invoices that already say LKR */
export function money(n) {
  return Number(n || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/* Amounts are kept to whole cents, so 0.1 + 0.2 style rounding errors never leave a tiny balance. */
export function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

/* More than zero, with at most two decimals */
export function isMoneyAmount(n) {
  return n > 0 && Math.abs(n - roundMoney(n)) < 1e-9
}

export function balanceDue(inv, paid) {
  return Math.max(0, roundMoney(inv.total - (paid || 0)))
}

/* Sum of payments per invoice id. */
export function paidByInvoice(payments) {
  const map = {}
  payments.forEach((p) => {
    map[p.invoiceId] = roundMoney((map[p.invoiceId] || 0) + p.amount)
  })
  return map
}

export function invoiceStatus(inv, paid) {
  const p = paid || 0
  if (p >= inv.total) return 'Paid'
  if (inv.dueDate < todayISO()) return 'Overdue'
  return p > 0 ? 'Partially Paid' : 'Unpaid'
}

/* Sample invoices + payments, made from the sample doctors and appointments. */
export function seedBilling(SEED) {
  let r = 23
  const rand = () => {
    r = (r * 9301 + 49297) % 233280
    return r / 233280
  }
  const pickOne = (list) => list[Math.floor(rand() * list.length)]
  const today = todayISO()
  const doctors = SEED.doctors.filter((d) => d.status === 'Active')
  const docById = (id) => SEED.doctors.find((d) => d.id === id)

  // Patients seen in the sample appointments
  const patients = []
  SEED.appointments.forEach((a) => {
    if (!patients.some((p) => p.patientId === a.patientId)) {
      patients.push({ patientName: a.patientName, patientId: a.patientId, phone: a.phone, age: a.age })
    }
  })

  // Visits to bill: completed sample appointments + older visits (46 to 8 days ago)
  const visits = []
  SEED.appointments
    .filter((a) => a.status === 'Completed')
    .forEach((a) => {
      // Some of today's finished visits are not billed yet ("Ready to bill")
      if (a.date === today && rand() < 0.35) return
      visits.push({
        appointmentId: a.id,
        walkIn: false,
        patientName: a.patientName,
        patientId: a.patientId,
        phone: a.phone,
        age: a.age,
        doctorId: a.doctorId,
        date: a.date,
        time: a.time,
      })
    })
  for (let off = -46; off <= -8; off++) {
    const date = addDays(today, off)
    if (dayKey(date) === 'sun') continue
    const count = 3 + Math.floor(rand() * 4)
    for (let i = 0; i < count; i++) {
      const p = pickOne(patients)
      visits.push({
        appointmentId: null,
        walkIn: rand() < 0.2,
        ...p,
        doctorId: pickOne(doctors).id,
        date,
        time: fromMinutes(9 * 60 + Math.floor(rand() * 32) * 15),
      })
    }
  }
  visits.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

  const invoices = []
  const payments = []
  const methodFor = () => {
    const x = rand()
    return x < 0.4 ? 'Cash' : x < 0.75 ? 'Card' : x < 0.9 ? 'Online Transfer' : 'Insurance'
  }
  const reference = (method) =>
    ({
      Cash: '',
      Card: `Visa •••• ${1000 + Math.floor(rand() * 9000)}`,
      'Online Transfer': `TRX${100000 + Math.floor(rand() * 900000)}`,
      Insurance: `${pickOne(['AIA', 'Ceylinco', 'Union Assurance'])} claim ${10000 + Math.floor(rand() * 90000)}`,
    })[method]
  const cashiers = ['Dilani Silva', 'Kavindu Fernando']

  visits.forEach((v, i) => {
    const d = docById(v.doctorId)
    const items = [{ description: `Consultation – ${d.title} ${d.fullName}`, qty: 1, price: d.fee }]
    const extras = BILLING_SERVICES[d.specialization] || []
    if (extras.length && rand() < 0.45) {
      const [name, price] = pickOne(extras)
      items.push({ description: name, qty: 1, price })
    }
    items.push({ description: 'Service charge', qty: 1, price: SERVICE_CHARGE })
    const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0)
    const discount = v.age >= 60 ? Math.round(subtotal * 0.1) : 0 // senior citizen discount
    const total = subtotal - discount
    const id = `INV-2026-${String(i + 1).padStart(4, '0')}`
    invoices.push({
      id,
      appointmentId: v.appointmentId,
      walkIn: v.walkIn,
      patientName: v.patientName,
      patientId: v.patientId,
      phone: v.phone,
      doctorId: v.doctorId,
      date: v.date,
      time: v.time,
      dueDate: addDays(v.date, PAYMENT_TERMS_DAYS),
      items,
      subtotal,
      discount,
      discountNote: discount ? 'Senior citizen (10%)' : '',
      total,
      createdBy: pickOne(cashiers),
    })

    // How much was paid
    const age = Math.round((new Date(`${today}T00:00:00`) - new Date(`${v.date}T00:00:00`)) / 86400000)
    const x = rand()
    const [full, part] = age >= 8 ? [0.88, 0.95] : age >= 1 ? [0.7, 0.85] : [0.6, 0.7]
    const pay = (amount, dayOffset) => {
      const date = addDays(v.date, dayOffset) > today ? today : addDays(v.date, dayOffset)
      const method = methodFor()
      payments.push({
        id: '',
        invoiceId: id,
        date,
        time: fromMinutes(Math.min(toMinutes(v.time) + 20 + Math.floor(rand() * 60), 19 * 60)),
        amount,
        method,
        reference: reference(method),
        receivedBy: pickOne(cashiers),
      })
    }
    if (x < full) pay(total, rand() < 0.85 ? 0 : 1 + Math.floor(rand() * 3))
    else if (x < part) pay(Math.round(total / 2 / 100) * 100, 0)
  })

  payments
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .forEach((p, i) => {
      p.id = `PAY-${String(i + 1).padStart(5, '0')}`
    })
  return { invoices, payments }
}
