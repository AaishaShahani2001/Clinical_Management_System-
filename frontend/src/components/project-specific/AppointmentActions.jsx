/* Shared appointment popups: quick details, cancel form, and the buttons that change a status. */

import { useState } from 'react'
import Button from '../common/Button.jsx'
import { Modal } from '../common/Overlays.jsx'
import Select from '../common/Select.jsx'
import Textarea from '../common/Textarea.jsx'
import { CANCEL_REASONS, apptAction, apptEnd, apptNextActions } from '../../features/other-modules/appointmentStatus.js'
import useEscapeKey from '../../hooks/useEscapeKey.js'
import { formatDate, formatPhone, formatTime, initials } from '../../utils/format.js'
import AppointmentStatusBadge from './AppointmentStatusBadge.jsx'
import Icon from './Icon.jsx'
import LinkButton from './LinkButton.jsx'

/* "Cancel Appointment" popup: a reason is required, notes are optional (required for "Other"). */
export function CancelModal({ appt: a, onClose, onConfirm }) {
  useEscapeKey(true, onClose)
  const [reason, setReason] = useState(CANCEL_REASONS[0])
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({ reason: false, notes: false })

  const submit = (e) => {
    e.preventDefault()
    const found = { reason: !reason, notes: reason === 'Other' && notes.trim().length < 3 }
    setErrors(found)
    if (found.reason || found.notes) return
    onConfirm(reason, notes)
  }

  return (
    <Modal
      isOpen
      size="sm"
      title="Cancel Appointment"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep Appointment
          </Button>
          <Button type="submit" form="cancelForm" variant="danger" icon={<Icon name="x" />}>
            Confirm Cancel
          </Button>
        </>
      }
    >
      <form id="cancelForm" className="flex flex-col gap-4" noValidate onSubmit={submit}>
        <p className="page-sub">
          {a.id} · {a.patientName}
        </p>
        <div className="cancel-summary">
          <Icon name="calendar" size={16} /> {formatDate(a.date)} at {formatTime(a.time)}
        </div>
        <Select
          id="cancelReason"
          label="Cancellation Reason"
          required
          placeholder="Select a reason"
          options={CANCEL_REASONS}
          value={reason}
          onChange={(value) => {
            setReason(value)
            setErrors((x) => ({ ...x, reason: false }))
          }}
          error={errors.reason && 'Please choose a reason'}
        />
        <Textarea
          id="cancelNotes"
          label="Additional Notes"
          maxLength={200}
          rows={3}
          placeholder="Optional remarks..."
          value={notes}
          onChange={(value) => {
            setNotes(value)
            setErrors((x) => ({ ...x, notes: false }))
          }}
          error={errors.notes && 'Please add a note when the reason is "Other"'}
        />
      </form>
    </Modal>
  )
}

/* Quick popup with the appointment's details and status buttons. */
export function AppointmentModal({ appt: a, doctors, detailsPath, onClose, onSetStatus }) {
  useEscapeKey(true, onClose)
  const d = doctors.find((x) => x.id === a.doctorId)
  const docName = d ? `${d.title} ${d.fullName}` : 'Removed doctor'
  const actions = [...apptNextActions(a)].reverse()

  return (
    <Modal
      isOpen
      title={`Appointment ${a.id}`}
      onClose={onClose}
      footer={
        <>
          <LinkButton variant="secondary" className="mr-auto" to={detailsPath}>
            Full details
          </LinkButton>
          {actions.map((s) => {
            const action = apptAction(a, s)
            return (
              <Button
                key={s}
                variant={action.variant}
                icon={action.icon ? <Icon name={action.icon} /> : undefined}
                onClick={() => {
                  onClose()
                  onSetStatus(a, s)
                }}
              >
                {action.label}
              </Button>
            )
          })}
        </>
      }
    >
      <div className="modal-when">
        <span>
          {formatDate(a.date)} · {formatTime(a.time)} – {formatTime(apptEnd(a))}
        </span>
        <AppointmentStatusBadge status={a.status} />
      </div>
      <div className="patient-row">
        <div className="avatar">{initials(a.patientName)}</div>
        <div>
          <div className="person-name">{a.patientName}</div>
          <div className="person-sub">
            {a.patientId} · {a.gender}, {a.age} yrs · {formatPhone(a.phone)}
          </div>
        </div>
      </div>
      <div className="detail-grid">
        <div>
          <div className="d-label">Doctor</div>
          <div className="d-value">{docName}</div>
        </div>
        <div>
          <div className="d-label">Specialization</div>
          <div className="d-value">{d ? d.specialization : '—'}</div>
        </div>
        <div>
          <div className="d-label">Type</div>
          <div className="d-value">{a.type}</div>
        </div>
        <div>
          <div className="d-label">Room</div>
          <div className="d-value">{d && d.room ? d.room : '—'}</div>
        </div>
        <div className="full">
          <div className="d-label">Reason for visit</div>
          <div className="d-value">{a.reason}</div>
        </div>
        {a.status === 'Cancelled' && a.cancelReason && (
          <div className="full">
            <div className="d-label">Cancellation reason</div>
            <div className="d-value">
              {a.cancelReason}
              {a.cancelNotes ? ` — ${a.cancelNotes}` : ''}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
