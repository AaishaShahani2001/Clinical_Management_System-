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
        <p className="mt-1 text-muted leading-[1.6]">
          {inv.id} · {inv.patientName}
        </p>
        <div className="grid grid-cols-3 gap-2.5 mt-3.5 mb-[18px] max-[640px]:grid-cols-1">
          <div className="px-3 py-2.5 border border-divider rounded-[6px] bg-app-background">
            <div className="text-[12px] text-muted">Total</div>
            <div className="mt-0.5 font-medium">{lkr(inv.total)}</div>
          </div>
          <div className="px-3 py-2.5 border border-divider rounded-[6px] bg-app-background">
            <div className="text-[12px] text-muted">Paid</div>
            <div className="mt-0.5 font-medium">{lkr(start.paid)}</div>
          </div>
          <div className="px-3 py-2.5 border border-divider rounded-[6px] bg-app-background">
            <div className="text-[12px] text-muted">Balance</div>
            <div className="mt-0.5 text-danger font-medium">{lkr(start.balance)}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 max-[640px]:grid-cols-1">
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
            <div className="flex gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => {
                  setAmount(String(start.balance))
                  clear('amount')
                }}
                className="px-2.5 border border-input-border h-7 rounded-full bg-white text-[12px]! font-semibold! text-muted cursor-pointer hover:border-primary hover:text-primary"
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
                  className="px-2.5 border border-input-border h-7 rounded-full bg-white text-[12px]! font-semibold! text-muted cursor-pointer hover:border-primary hover:text-primary"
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
