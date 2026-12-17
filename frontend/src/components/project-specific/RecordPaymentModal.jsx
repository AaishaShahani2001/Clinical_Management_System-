import { useState } from 'react'
import Button from '../common/Button.jsx'
import DatePicker from '../common/DatePicker.jsx'
import InputField from '../common/InputField.jsx'
import { Modal } from '../common/Overlays.jsx'
import Select from '../common/Select.jsx'
import Icon from './Icon.jsx'
import {
  PAYMENT_METHODS,
  PAYMENT_REF,
  balanceDue,
  isMoneyAmount,
  lkr,
  money,
  paidByInvoice,
  roundMoney,
} from '../../features/other-modules/billing.js'
import { loadData, nextId, saveData } from '../../features/other-modules/clinicData.js'
import useAuth from '../../hooks/useAuth.js'
import useEscapeKey from '../../hooks/useEscapeKey.js'
import { fromMinutes, nowMin, todayISO } from '../../utils/format.js'
import { showToast } from '../../utils/showToast.jsx'
import './RecordPaymentModal.css'

/* What has been paid on an invoice so far, from the latest saved payments. */
function balanceOf(inv) {
  const paid = paidByInvoice(loadData('payments'))[inv.id] || 0
  return { paid, balance: balanceDue(inv, paid) }
}

/* "Record Payment" popup for one invoice. Saves the payment, then calls onSaved(payment, balanceLeft). */
export default function RecordPaymentModal({ invoice: inv, onClose, onSaved }) {
  const { user } = useAuth()
  useEscapeKey(true, onClose)
  const today = todayISO()
  const [start] = useState(() => balanceOf(inv))
  const [amount, setAmount] = useState(String(start.balance))
  const [date, setDate] = useState(today)
  const [method, setMethod] = useState(PAYMENT_METHODS[0])
  const [ref, setRef] = useState('')
  const [bad, setBad] = useState({})
  const half = Math.round(start.balance / 2 / 100) * 100
  const refInfo = PAYMENT_REF[method]
  const a = Number(amount) || 0

  const clear = (k) => setBad((b) => ({ ...b, [k]: false }))

  const submit = (e) => {
    e.preventDefault()
    const payments = loadData('payments') // latest, in case another window recorded one
    const fresh = balanceOf(inv)
    const n = Number(amount)
    const found = {
      amount: !isMoneyAmount(n) || n > fresh.balance,
      date: !date || date < inv.date || date > today,
      ref: refInfo.required && ref.trim().length < 3,
    }
    setBad(found)
    if (Object.values(found).some(Boolean)) return

    const p = {
      id: nextId(payments, 'PAY-', 5),
      invoiceId: inv.id,
      date,
      time: fromMinutes(nowMin()),
      amount: roundMoney(n),
      method,
      reference: ref.trim(),
      receivedBy: user?.name || 'Staff',
    }
    saveData('payments', [...payments, p])
    const left = roundMoney(fresh.balance - n)
    showToast(left <= 0 ? `${inv.id} is now fully paid` : `${lkr(n)} recorded · ${lkr(left)} still due`)
    onClose()
    if (onSaved) onSaved(p, left)
  }

  return (
    <Modal
      isOpen
      title="Record Payment"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="recordPaymentForm" icon={<Icon name="check" />}>
            {a >= start.balance ? 'Save · Fully paid' : `Save ${lkr(a, Number.isInteger(a))}`}
          </Button>
        </>
      }
    >
      <form id="recordPaymentForm" noValidate onSubmit={submit}>
        <p className="page-sub">
          {inv.id} · {inv.patientName}
        </p>
        <div className="rp-summary">
          <div>
            <div className="d-label">Total</div>
            <div className="d-value">{lkr(inv.total)}</div>
          </div>
          <div>
            <div className="d-label">Paid</div>
            <div className="d-value">{lkr(start.paid)}</div>
          </div>
          <div>
            <div className="d-label">Balance</div>
            <div className="d-value danger">{lkr(start.balance)}</div>
          </div>
        </div>
        <div className="rp-grid">
          <div>
            <InputField
              label="Amount (LKR)"
              required
              error={bad.amount && `Enter an amount between 1 and ${money(start.balance)}`}
              id="rpAmount"
              autoFocus
              type="number"
              min="1"
              step="50"
              value={amount}
              onChange={(value) => {
                setAmount(value)
                clear('amount')
              }}
            />
            <div className="quick-amounts">
              <button
                type="button"
                onClick={() => {
                  setAmount(String(start.balance))
                  clear('amount')
                }}
              >
                Full balance
              </button>
              {half > 0 && half < start.balance && (
                <button
                  type="button"
                  onClick={() => {
                    setAmount(String(half))
                    clear('amount')
                  }}
                >
                  Half
                </button>
              )}
            </div>
          </div>
          <DatePicker
            label="Payment date"
            required
            error={bad.date && 'Pick a date between the invoice date and today'}
            id="rpDate"
            min={inv.date}
            max={today}
            value={date}
            onChange={(value) => {
              setDate(value)
              clear('date')
            }}
          />
          <Select
            label="Payment method"
            required
            id="rpMethod"
            value={method}
            onChange={(value) => {
              setMethod(value)
              clear('ref')
            }}
            options={PAYMENT_METHODS}
          />
          <InputField
            label={refInfo.label}
            required={refInfo.required}
            error={bad.ref && 'This reference is required'}
            helperText={refInfo.hint}
            id="rpRef"
            maxLength={40}
            placeholder={refInfo.ph}
            value={ref}
            onChange={(value) => {
              setRef(value)
              clear('ref')
            }}
          />
        </div>
      </form>
    </Modal>
  )
}
