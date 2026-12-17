import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, Play } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import Textarea from '../../components/common/Textarea.jsx'
import {
  formatDisplayDate,
  getInitials,
  getStatusBadgeProps,
} from '../../features/clinical/clinicalFormatters.js'
import { APPOINTMENT_STATUSES } from '../../features/clinical/mockClinicalData.js'
import useClinical from '../../features/clinical/useClinical.js'
import { patientAge } from '../../services/patientService.js'

function SummaryRow({ label, value }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-4 py-2 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-body-text">{value || '—'}</dd>
    </div>
  )
}

export default function DoctorAppointmentDetailsPage() {
  const { appointmentId } = useParams()
  const navigate = useNavigate()
  const { appointments, patients, updateAppointment } = useClinical()

  const appointment = appointments.find((item) => item.id === appointmentId)
  const patient = patients.find((item) => item.id === appointment?.patientId)

  const [notes, setNotes] = useState(appointment?.notes || '')
  const [editingNotes, setEditingNotes] = useState(false)
  const [feedback, setFeedback] = useState('')

  if (!appointment) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <h1 className="text-main-heading font-semibold text-[#0F172A]">Appointment not found</h1>
        <p className="mt-2 text-body text-muted">
          The requested appointment could not be located in your assigned list.
        </p>
        <Button className="mt-4" variant="secondary" onClick={() => navigate('/doctor/appointments')}>
          Back to My Appointments
        </Button>
      </section>
    )
  }

  const age = patient?.dateOfBirth ? patientAge(patient.dateOfBirth) : null
  const badge = getStatusBadgeProps(appointment.status)
  const allergiesLabel =
    patient?.allergies?.length > 0
      ? patient.allergies.map((a) => (typeof a === 'string' ? a : a.name)).join(', ')
      : 'None recorded'
  const conditionsLabel =
    patient?.conditions?.length > 0 ? patient.conditions.join(', ') : 'None recorded'

  async function handleStatusChange(nextStatus) {
    await updateAppointment(appointment.id, { status: nextStatus })
    setFeedback(`Appointment status updated to ${nextStatus}.`)
  }

  async function handleSaveNotes() {
    await updateAppointment(appointment.id, { notes })
    setEditingNotes(false)
    setFeedback('Appointment notes saved.')
  }

  function startOrOpenConsultation() {
    if (appointment.consultationId) {
      navigate(`/doctor/consultations/${appointment.consultationId}`)
      return
    }
    navigate(`/doctor/consultations/new?appointmentId=${appointment.id}`)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">
            Appointment {appointment.id}
          </h1>
          <p className="mt-1 text-body text-muted">
            Patient information &amp; appointment details
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            icon={<ArrowLeft />}
            onClick={() => navigate('/doctor/appointments')}
          >
            Back
          </Button>
          <Button icon={<Play />} onClick={startOrOpenConsultation}>
            {appointment.consultationId ? 'Open Consultation' : 'Start Consultation'}
          </Button>
        </div>
      </div>

      {feedback && (
        <Feedback type="success" message={feedback} onClose={() => setFeedback('')} />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-[12px] border border-divider bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">Patient Summary</h2>
            {patient && (
              <Link
                to={`/doctor/medical-records/${patient.id}`}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:text-primary-dark"
              >
                <FileText aria-hidden="true" className="size-4" />
                Full Medical Record
              </Link>
            )}
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-light text-[13px] font-semibold text-primary">
              {getInitials(appointment.patientName)}
            </span>
            <div>
              <p className="text-[15px] font-semibold text-[#0F172A]">{appointment.patientName}</p>
              <p className="text-[13px] text-muted">
                {appointment.patientId}
                {age != null ? ` · ${age} yrs` : ''}
                {patient?.gender ? ` · ${patient.gender}` : ''}
              </p>
            </div>
          </div>

          <dl className="mt-4 divide-y divide-divider/60">
            <SummaryRow label="Blood group" value={patient?.bloodGroup || '—'} />
            <SummaryRow label="Phone" value={patient?.phone || '—'} />
            <SummaryRow label="Allergies" value={allergiesLabel} />
            <SummaryRow label="Conditions" value={conditionsLabel} />
          </dl>
        </section>

        <section className="rounded-[12px] border border-divider bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Appointment Details
            </h2>
            <div className="w-40">
              <Select
                aria-label="Update appointment status"
                value={appointment.status}
                onChange={handleStatusChange}
                options={APPOINTMENT_STATUSES}
              />
            </div>
          </div>

          <dl className="mt-4 divide-y divide-divider/60">
            <SummaryRow
              label="Date & time"
              value={`${formatDisplayDate(appointment.date)} · ${appointment.time}`}
            />
            <SummaryRow label="Type" value={appointment.type} />
            <SummaryRow label="Reason" value={appointment.reason} />
            <SummaryRow
              label="Status"
              value={
                <StatusBadge status={badge.status} variant={badge.variant} label={badge.label} />
              }
            />
            <SummaryRow label="Doctor" value={appointment.doctorName} />
            <div className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-4 py-2 text-[13px]">
              <dt className="text-muted">Notes</dt>
              <dd className="font-medium text-body-text">
                {editingNotes ? (
                  <div className="flex flex-col gap-2">
                    <Textarea
                      rows={3}
                      value={notes}
                      onChange={setNotes}
                      placeholder="Add clinical pre-visit notes..."
                    />
                    <div className="flex gap-2">
                      <Button className="!h-8 !px-3 !text-[12px]" onClick={handleSaveNotes}>
                        Save Notes
                      </Button>
                      <Button
                        variant="secondary"
                        className="!h-8 !px-3 !text-[12px]"
                        onClick={() => {
                          setNotes(appointment.notes || '')
                          setEditingNotes(false)
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <span>{appointment.notes || 'No pre-visit notes.'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotes(appointment.notes || '')
                        setEditingNotes(true)
                      }}
                      className="shrink-0 text-[12px] font-medium text-primary hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                )}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  )
}
