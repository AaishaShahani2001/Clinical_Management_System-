/* Appointment Details & Status Management — Oshani
   Shared by the admin and receptionist portals. */

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import AppointmentStatusBadge from '../../../components/project-specific/AppointmentStatusBadge.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import {
  OPEN_STATUSES,
  apptAction,
  apptEnd,
  apptHistory,
  apptNextActions,
  previousBeforeCheckIn,
} from '../../../features/other-modules/appointmentStatus.js'
import { loadData } from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import useBillingPaths from '../../../hooks/useBillingPaths.js'
import useAppointmentStatus from '../../../hooks/useAppointmentStatus.jsx'
import { formatDate, formatPhone, formatStamp, formatTime, initials, todayISO } from '../../../utils/format.js'

const stepTone1 = {
  done: 'before:bg-success',
  stopped: 'before:bg-divider',
  noshow: 'before:bg-divider',
  pending: 'before:bg-divider',
  current: 'before:bg-divider',
}
const stepTone2 = {
  done: 'border-success bg-success text-white',
  stopped: 'border-danger bg-danger text-white',
  noshow: 'border-[#B45309] bg-[#B45309] text-white',
  pending: 'border-divider bg-white text-muted',
  current: 'border-primary bg-white text-primary shadow-[0_0_0_4px_rgba(37,99,235,0.12)]',
}
const stepTone3 = { done: '', stopped: '', noshow: '', pending: 'text-muted', current: 'text-muted' }
const stepTone4 = { done: '', stopped: '', noshow: '', pending: 'italic', current: 'italic' }

const lkr = (n) => `LKR ${Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const FLOW = ['Scheduled', 'Confirmed', 'Checked In', 'Completed']

function Item({ label, children, full }) {
  return (
    <div className={full ? 'col-span-2' : ''}>
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="mt-1 font-medium wrap-break-word">{children}</dd>
    </div>
  )
}

export default function AppointmentDetails() {
  const { appointmentId } = useParams()
  const paths = useAppointmentPaths()
  const billing = useBillingPaths()
  const navigate = useNavigate()
  const [doctors] = useState(() => loadData('doctors'))
  const [invoices, setInvoices] = useState(() => loadData('invoices'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const { setStatus, cancelModal } = useAppointmentStatus(appointments, setAppointments)
  const appt = appointments.find((a) => a.id === appointmentId)

  useEffect(() => {
    const onStorage = () => {
      setAppointments(loadData('appointments'))
      setInvoices(loadData('invoices'))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const crumbs = [{ label: 'Appointments', to: paths.list }, { label: appointmentId }]

  if (!appt) {
    return (
      <ClinicPage crumbs={crumbs} title="Appointment not found">
        <EmptyState
          variant="no-results"
          title={`Appointment "${appointmentId}" was not found`}
          description="It may have been removed. Go back to the list to find another appointment."
          action={
            <LinkButton to={paths.list} icon={<Icon name="arrowLeft" />}>
              Back to Appointment List
            </LinkButton>
          }
        />
      </ClinicPage>
    )
  }

  const a = appt
  const d = doctors.find((x) => x.id === a.doctorId)
  const s = a.status

  /* ---------- Header actions ---------- */
  const next = apptNextActions(a)
  const btn = (status) => {
    const act = apptAction(a, status)
    return (
      <Button
        key={`${status}-${act.label}`}
        variant={act.variant}
        icon={act.icon ? <Icon name={act.icon} /> : undefined}
        onClick={() => setStatus(a, status)}
      >
        {act.label}
      </Button>
    )
  }
  const actions = []
  if (next.includes('Confirmed') && s === 'Scheduled') actions.push(btn('Confirmed'))
  if (next.includes('Checked In')) actions.push(btn('Checked In'))
  if (s === 'Checked In') actions.push(btn(previousBeforeCheckIn(a)), btn('Completed'))
  if (next.includes('No Show')) actions.push(btn('No Show'))
  if (OPEN_STATUSES.includes(s)) {
    actions.push(
      <LinkButton key="reschedule" variant="secondary" icon={<Icon name="calendarClock" />} to={paths.reschedule(a.id)}>
        Reschedule
      </LinkButton>,
      btn('Cancelled'),
    )
  }
  if (s !== 'Cancelled' && s !== 'No Show') {
    const inv = s === 'Completed' && invoices.find((i) => i.appointmentId === a.id)
    if (inv) {
      actions.push(
        <LinkButton key="inv" variant="secondary" icon={<Icon name="checkCircle" />} to={billing.invoice(inv.id)}>
          Invoiced · {inv.id}
        </LinkButton>,
      )
    } else {
      actions.push(
        <Button
          key="inv"
          variant="secondary"
          icon={<Icon name="fileText" />}
          disabled={s !== 'Completed'}
          title={s === 'Completed' ? undefined : 'Available after the visit is completed'}
          onClick={() => navigate(billing.billVisit(a.id))}
        >
          Generate Invoice
        </Button>,
      )
    }
  }

  /* ---------- Timeline ---------- */
  const hist = apptHistory(a)
  const when = (st) => hist.find((h) => h.status === st)
  let steps
  if (s === 'Cancelled' || s === 'No Show') {
    steps = FLOW.filter((st) => when(st)).map((st) => ({ name: st, cls: 'done', time: formatStamp(when(st).at) }))
    const end = when(s)
    steps.push({ name: s, cls: s === 'Cancelled' ? 'stopped' : 'noshow', time: end ? formatStamp(end.at) : '' })
  } else {
    const pending = {
      Confirmed: 'Awaiting confirmation',
      'Checked In': a.date === todayISO() ? 'Waiting for patient' : `Opens on ${formatDate(a.date)}`,
      Completed: 'Pending consultation',
    }
    let currentSet = false
    steps = FLOW.map((st) => {
      const h = when(st)
      if (h) return { name: st, cls: 'done', time: formatStamp(h.at) }
      const cls = currentSet ? 'pending' : 'current'
      currentSet = true
      return { name: st, cls, time: pending[st] }
    })
  }
  const dotIcon = (st) => {
    if (st.cls.includes('done')) return <Icon name="check" size={16} />
    if (st.cls === 'stopped') return <Icon name="x" size={16} />
    if (st.cls === 'noshow') return <Icon name="alert" size={16} />
    return null
  }

  const moves = a.reschedules || []
  const stamp = (p) => formatStamp(`${p.date}T${p.time}`)

  return (
    <ClinicPage
      crumbs={crumbs}
      title={
        <span className="flex flex-wrap items-center gap-3">
          Appointment {a.id} <AppointmentStatusBadge status={s} />
        </span>
      }
      actions={actions}
    >
      {/* Status timeline */}
      <section className="border border-divider bg-white rounded-[10px]">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
          <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
            <Icon name="clock" />
          </div>
          <div>
            <h2 className="text-[16px] leading-6 font-medium">Status Timeline</h2>
            <p className="text-[12px] text-muted">Last updated {formatStamp(hist[hist.length - 1].at)}</p>
          </div>
        </div>
        <div className="p-5 max-[640px]:p-3.5">
          <ol className="grid grid-flow-col auto-cols-fr max-[1100px]:gap-[18px] max-[1100px]:grid-flow-row">
            {steps.map((st) => (
              <li
                key={st.name}
                className={`relative pr-4 before:absolute before:top-[15px] before:left-8 before:right-0 before:h-0.5 last:before:hidden max-[1100px]:before:hidden ${stepTone1[st.cls]}`}
              >
                <div
                  className={`relative grid place-items-center size-8 border-2 z-1 rounded-full ${stepTone2[st.cls]}`}
                >
                  {dotIcon(st)}
                </div>
                <div className={`mt-3 font-semibold ${stepTone3[st.cls]}`}>{st.name}</div>
                <div className={`mt-1 text-[13px] text-muted ${stepTone4[st.cls]}`}>{st.time}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="grid grid-cols-2 items-start gap-5 mt-5 max-[1100px]:grid-cols-1">
        {/* Patient */}
        <section className="border border-divider bg-white rounded-[10px]">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
            <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
              <Icon name="user" />
            </div>
            <h2 className="text-[16px] leading-6 font-medium">Patient Information</h2>
          </div>
          <div className="p-5 max-[640px]:p-3.5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-[18px]">
              <Item label="Name" full>
                <div className="flex items-center gap-3">
                  <div className="grid place-items-center size-11 overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[13px] shrink-0">
                    {initials(a.patientName)}
                  </div>
                  <div>
                    <div>{a.patientName}</div>
                    <div className="text-[12px] text-muted">
                      {a.gender}, {a.age} years
                    </div>
                  </div>
                </div>
              </Item>
              <Item label="Patient ID">{a.patientId}</Item>
              <Item label="Phone">{formatPhone(a.phone)}</Item>
              <Item label="Appointment Type">{a.type}</Item>
              <Item label="Booked On">{a.createdAt ? formatStamp(a.createdAt) : '—'}</Item>
              <Item label="Reason for Visit" full>
                <div className="px-3.5 py-3 border border-divider rounded-[6px] bg-app-background leading-[1.6]">
                  {a.reason}
                </div>
              </Item>
            </dl>
          </div>
        </section>

        {/* Doctor */}
        <section className="border border-divider bg-white rounded-[10px]">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
            <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
              <Icon name="stethoscope" />
            </div>
            <h2 className="text-[16px] leading-6 font-medium">Doctor Information</h2>
          </div>
          <div className="p-5 max-[640px]:p-3.5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-[18px]">
              {d ? (
                <>
                  <Item label="Name" full>
                    <div className="flex items-center gap-3">
                      <div className="grid place-items-center size-11 overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[13px] shrink-0">
                        {d.photo ? (
                          <img src={d.photo} alt="" className="size-full object-cover" />
                        ) : (
                          initials(d.fullName)
                        )}
                      </div>
                      <div>
                        <div>
                          {d.title} {d.fullName}
                        </div>
                        <div className="text-[12px] text-muted">
                          {d.specialization}
                          {d.room ? ` • ${d.room}` : ''}
                        </div>
                      </div>
                    </div>
                  </Item>
                  <Item label="Date & Time">
                    {formatStamp(`${a.date}T${a.time}`)}
                    <div className="text-[12px] text-muted">
                      {a.duration || 15} minutes · until {formatTime(apptEnd(a))}
                    </div>
                  </Item>
                  <Item label="SLMC Reg">SLMC-{d.slmcNo}</Item>
                  <Item label="Consultation Fee">{lkr(d.fee)}</Item>
                  <Item label="Phone">{formatPhone(d.phone)}</Item>
                  {paths.isAdmin && (
                    <Item label="" full>
                      <Link
                        className="text-primary font-semibold text-[13px] hover:underline"
                        to={`/admin/staff?view=${encodeURIComponent(d.id)}`}
                      >
                        View doctor profile
                      </Link>
                    </Item>
                  )}
                </>
              ) : (
                <>
                  <Item label="Doctor" full>
                    This doctor has been removed
                  </Item>
                  <Item label="Date & Time">{formatStamp(`${a.date}T${a.time}`)}</Item>
                </>
              )}
            </dl>
          </div>
        </section>
      </div>

      {/* Cancellation details (only for cancelled appointments) */}
      {s === 'Cancelled' && (
        <section className="mt-5 border border-danger-hover-light bg-white rounded-[10px]">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
            <div className="grid place-items-center size-9 rounded-[6px] bg-danger-light text-danger shrink-0">
              <Icon name="x" />
            </div>
            <div>
              <h2 className="text-[16px] leading-6 font-medium">Cancellation Details</h2>
              <p className="text-[12px] text-muted">
                {a.cancelledAt ? `Cancelled on ${formatStamp(a.cancelledAt)}` : 'This appointment was cancelled'}
              </p>
            </div>
          </div>
          <div className="p-5 max-[640px]:p-3.5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-[18px]">
              <Item label="Cancellation Reason">{a.cancelReason || 'Not recorded'}</Item>
              <Item label="Additional Notes">{a.cancelNotes || '—'}</Item>
            </dl>
          </div>
        </section>
      )}

      {/* Reschedule history (only when the appointment was moved) */}
      {moves.length > 0 && (
        <section className="mt-5 border border-divider bg-white rounded-[10px]">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
            <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
              <Icon name="calendarClock" />
            </div>
            <div>
              <h2 className="text-[16px] leading-6 font-medium">Reschedule History</h2>
              <p className="text-[12px] text-muted">
                Moved {moves.length} time{moves.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="p-5 max-[640px]:p-3.5">
            <ul className="flex flex-col gap-3.5">
              {[...moves].reverse().map((m) => {
                const nd = doctors.find((x) => x.id === m.to.doctorId)
                const changedDoc =
                  m.from.doctorId !== m.to.doctorId
                    ? ` · now with ${nd ? `${nd.title} ${nd.fullName}` : 'a removed doctor'}`
                    : ''
                return (
                  <li
                    key={m.at + m.to.date + m.to.time}
                    className="not-first:pt-3.5 not-first:border-t not-first:border-t-divider"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-muted line-through">{stamp(m.from)}</span>{' '}
                      <Icon name="chevronRight" size={14} /> <strong>{stamp(m.to)}</strong>
                      {changedDoc}
                    </div>
                    <div className="text-[12px] text-muted">
                      {m.reason}
                      {m.notes ? ` — ${m.notes}` : ''} · changed {formatStamp(m.at)}
                      {m.late ? ' · late change' : ''}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      {cancelModal}
    </ClinicPage>
  )
}
