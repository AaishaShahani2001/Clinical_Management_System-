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
import './AppointmentDetails.css'

const lkr = (n) => `LKR ${Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const FLOW = ['Scheduled', 'Confirmed', 'Checked In', 'Completed']

function Item({ label, children, full }) {
  return (
    <div className={full ? 'full' : ''}>
      <dt>{label}</dt>
      <dd>{children}</dd>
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
      <ClinicPage scope="page-appointment-details" crumbs={crumbs} title="Appointment not found">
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
      const cls = currentSet ? 'pending' : 'pending current'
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
      scope="page-appointment-details"
      crumbs={crumbs}
      title={
        <span className="title-row">
          Appointment {a.id} <AppointmentStatusBadge status={s} />
        </span>
      }
      actions={actions}
    >
      {/* Status timeline */}
      <section className="card">
        <div className="card-head">
          <div className="card-head-icon">
            <Icon name="clock" />
          </div>
          <div>
            <h2 className="card-title">Status Timeline</h2>
            <p className="card-sub">Last updated {formatStamp(hist[hist.length - 1].at)}</p>
          </div>
        </div>
        <div className="card-body">
          <ol className="timeline">
            {steps.map((st) => (
              <li key={st.name} className={`step ${st.cls}`}>
                <div className="step-dot">{dotIcon(st)}</div>
                <div className="step-name">{st.name}</div>
                <div className="step-time">{st.time}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="info-cols">
        {/* Patient */}
        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="user" />
            </div>
            <h2 className="card-title">Patient Information</h2>
          </div>
          <div className="card-body">
            <dl className="info-list">
              <Item label="Name" full>
                <div className="person-block">
                  <div className="avatar">{initials(a.patientName)}</div>
                  <div>
                    <div className="big">{a.patientName}</div>
                    <div className="person-sub">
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
                <div className="reason-box">{a.reason}</div>
              </Item>
            </dl>
          </div>
        </section>

        {/* Doctor */}
        <section className="card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="stethoscope" />
            </div>
            <h2 className="card-title">Doctor Information</h2>
          </div>
          <div className="card-body">
            <dl className="info-list">
              {d ? (
                <>
                  <Item label="Name" full>
                    <div className="person-block">
                      <div className="avatar">{d.photo ? <img src={d.photo} alt="" /> : initials(d.fullName)}</div>
                      <div>
                        <div className="big">
                          {d.title} {d.fullName}
                        </div>
                        <div className="person-sub">
                          {d.specialization}
                          {d.room ? ` • ${d.room}` : ''}
                        </div>
                      </div>
                    </div>
                  </Item>
                  <Item label="Date & Time">
                    {formatStamp(`${a.date}T${a.time}`)}
                    <div className="person-sub">
                      {a.duration || 15} minutes · until {formatTime(apptEnd(a))}
                    </div>
                  </Item>
                  <Item label="SLMC Reg">SLMC-{d.slmcNo}</Item>
                  <Item label="Consultation Fee">{lkr(d.fee)}</Item>
                  <Item label="Phone">{formatPhone(d.phone)}</Item>
                  {paths.isAdmin && (
                    <Item label="" full>
                      <Link className="link" to={`/admin/staff?view=${encodeURIComponent(d.id)}`}>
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
        <section className="card cancel-card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="x" />
            </div>
            <div>
              <h2 className="card-title">Cancellation Details</h2>
              <p className="card-sub">
                {a.cancelledAt ? `Cancelled on ${formatStamp(a.cancelledAt)}` : 'This appointment was cancelled'}
              </p>
            </div>
          </div>
          <div className="card-body">
            <dl className="info-list">
              <Item label="Cancellation Reason">{a.cancelReason || 'Not recorded'}</Item>
              <Item label="Additional Notes">{a.cancelNotes || '—'}</Item>
            </dl>
          </div>
        </section>
      )}

      {/* Reschedule history (only when the appointment was moved) */}
      {moves.length > 0 && (
        <section className="card move-card">
          <div className="card-head">
            <div className="card-head-icon">
              <Icon name="calendarClock" />
            </div>
            <div>
              <h2 className="card-title">Reschedule History</h2>
              <p className="card-sub">
                Moved {moves.length} time{moves.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="card-body">
            <ul className="move-list">
              {[...moves].reverse().map((m) => {
                const nd = doctors.find((x) => x.id === m.to.doctorId)
                const changedDoc =
                  m.from.doctorId !== m.to.doctorId
                    ? ` · now with ${nd ? `${nd.title} ${nd.fullName}` : 'a removed doctor'}`
                    : ''
                return (
                  <li key={m.at + m.to.date + m.to.time}>
                    <div className="move-when">
                      <span className="old">{stamp(m.from)}</span> <Icon name="chevronRight" size={14} />{' '}
                      <strong>{stamp(m.to)}</strong>
                      {changedDoc}
                    </div>
                    <div className="person-sub">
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
