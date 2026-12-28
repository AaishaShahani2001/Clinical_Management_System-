import { DISCOUNT_NOTES, DISCOUNT_RATES } from '../constants/billing.js'
import { toDateOnlyISO, todayISO } from './scheduleSlots.js'

export function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

export function isMoneyAmount(value) {
  const num = Number(value)
  return Number.isFinite(num) && num > 0 && Math.abs(num - roundMoney(num)) < 1e-9
}

export function balanceDue(total, paidTotal = 0) {
  return Math.max(0, roundMoney(Number(total || 0) - Number(paidTotal || 0)))
}

export function sumPayments(payments = []) {
  return roundMoney(payments.reduce((acc, item) => acc + Number(item.amount || 0), 0))
}

export function deriveInvoiceStatus({ total, dueDate }, paidTotal = 0, today = todayISO()) {
  const totalNum = roundMoney(total)
  const paidNum = roundMoney(paidTotal)
  const dueIso = toDateOnlyISO(dueDate)

  if (paidNum >= totalNum && totalNum > 0) return 'Paid'
  if (dueIso && dueIso < today) return 'Overdue'
  if (paidNum > 0) return 'Partially Paid'
  return 'Unpaid'
}

export function calculateInvoiceTotals({ items = [], discountType = 'NONE', customDiscount = 0, discountNote = '' }) {
  const subtotal = roundMoney(
    items.reduce((acc, item) => acc + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0),
  )

  let discountAmount = 0
  let resolvedNote = String(discountNote || '').trim() || null

  if (DISCOUNT_RATES[discountType]) {
    discountAmount = Math.round(subtotal * DISCOUNT_RATES[discountType])
    resolvedNote = resolvedNote || DISCOUNT_NOTES[discountType]
  } else if (discountType === 'CUSTOM') {
    discountAmount = Math.min(subtotal, Math.max(0, roundMoney(customDiscount)))
  } else {
    resolvedNote = null
  }

  const total = Math.max(0, roundMoney(subtotal - discountAmount))
  return {
    subtotal,
    discountAmount,
    discountNote: resolvedNote,
    total,
  }
}

export function formatLkr(amount, short = false) {
  const digits = short ? 0 : 2
  return `LKR ${Number(amount || 0).toLocaleString('en-LK', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`
}
