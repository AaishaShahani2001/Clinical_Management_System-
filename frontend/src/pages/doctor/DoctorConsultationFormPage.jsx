import { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, Pill, Plus, Save } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import InputField from '../../components/common/InputField.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import Textarea from '../../components/common/Textarea.jsx'
import {
  doctorShortName,
  formatDisplayDate,
  getStatusBadgeProps,
} from '../../features/clinical/clinicalFormatters.js'
import useClinical from '../../features/clinical/useClinical.js'
import useAuth from '../../hooks/useAuth.js'

const CONSULTATION_TYPES = ['Follow-up', 'New visit', 'Review', 'Emergency']
const SEVERITY_OPTIONS = ['Mild', 'Moderate', 'Severe']

const ICD_SUGGESTIONS = [
  { code: 'I10', label: 'Essential hypertension (I10)' },
  { code: 'J20', label: 'Acute bronchitis (J20)' },
  { code: 'E11.9', label: 'Type 2 diabetes mellitus (E11.9)' },
  { code: 'R73.03', label: 'Pre-diabetes (R73.03)' },
  { code: 'J30.9', label: 'Allergic rhinitis (J30.9)' },
  { code: 'J45.2', label: 'Mild intermittent asthma (J45.2)' },
]

export default function DoctorConsultationFormPage() {
  const { consultationId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { appointments, consultations, patients, saveConsultation } = useClinical()
  const diagnosisSectionRef = useRef(null)

  const appointmentParam = searchParams.get('appointmentId')
  const patientParam = searchParams.get('patientId')

  const existing = consultationId
    ? consultations.find((item) => item.id === consultationId)
    : null
  const linkedAppointment = appointments.find(
    (apt) => apt.id === (existing?.appointmentId || appointmentParam),
  )

  const defaultPatientId =
    existing?.patientId || linkedAppointment?.patientId || patientParam || patients[0]?.id || 'PAT-001'

  const [values, setValues] = useState(() => ({
    patientId: defaultPatientId,
    appointmentId: existing?.appointmentId || linkedAppointment?.id || '',
    date: existing?.date || new Date().toISOString().slice(0, 10),
    startedAt: existing?.startedAt || '09:05',
    type: existing?.type || linkedAppointment?.type || 'Follow-up',
    chiefComplaint: existing?.chiefComplaint || linkedAppointment?.reason || '',
    symptoms: existing?.symptoms || linkedAppointment?.notes || '',
    vitals: existing?.vitals || 'BP 120/80 · HR 74 · Temp 36.7°C',
    examinationFindings: existing?.examinationFindings || '',
    doctorNotes: existing?.doctorNotes || '',
    diagnosis: existing?.diagnosis || '',
    icdCode: existing?.icdCode || '',
    severity: existing?.severity || 'Mild',
    treatmentPlan: existing?.treatmentPlan || '',
    followUpDate: existing?.followUpDate || '',
  }))

  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')

  const activePatient = patients.find((p) => p.id === values.patientId)

  const patientRecentConsultations = useMemo(
    () =>
      consultations
        .filter((c) => c.patientId === values.patientId && c.id !== existing?.id)
        .slice(0, 4),
    [consultations, values.patientId, existing?.id],
  )

  function updateField(field, nextValue) {
    setValues((current) => ({ ...current, [field]: nextValue }))
    setErrors((current) => {
      if (!current[field]) return current
      const copy = { ...current }
      delete copy[field]
      return copy
    })
  }

  function validate(requireDiagnosis = false) {
    const next = {}
    if (!values.patientId) next.patientId = 'Select a patient.'
    if (!values.chiefComplaint.trim()) next.chiefComplaint = 'Enter chief complaint.'
    if (!values.symptoms.trim()) next.symptoms = 'Enter presenting symptoms.'
    if (requireDiagnosis) {
      if (!values.diagnosis.trim()) next.diagnosis = 'Primary diagnosis is required to complete.'
      if (!values.treatmentPlan.trim()) next.treatmentPlan = 'Treatment plan is required to complete.'
    }
    return next
  }

  async function handleSave(targetStatus) {
    const requireDiagnosis = targetStatus === 'Completed'
    const nextErrors = validate(requireDiagnosis)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.diagnosis || nextErrors.treatmentPlan) {
        diagnosisSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      return
    }

    setSaving(true)
    const saved = await saveConsultation({
      ...(existing ? { id: existing.id } : {}),
      ...values,
      patientName: activePatient?.name || existing?.patientName || 'Patient',
      doctorId: user?.id || 'DOC-001',
      doctorName: user?.name || 'Dr. Kamal Silva',
      status: targetStatus,
      prescriptionId: existing?.prescriptionId || null,
    })
    setSaving(false)

    setFeedback(
      targetStatus === 'Completed'
        ? `Consultation ${saved.id} completed and saved.`
        : `Draft saved for consultation ${saved.id}.`,
    )

    if (!existing && saved?.id) {
      navigate(`/doctor/consultations/${saved.id}`, { replace: true })
    }
  }

  const currentStatus = existing?.status || 'In progress'
  const badge = getStatusBadgeProps(currentStatus)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">
            Consultation Creation &amp; Management
          </h1>
          <p className="mt-1 text-body text-muted">
            {activePatient?.name || 'Select Patient'} · {values.patientId}
            {values.appointmentId ? ` · ${values.appointmentId}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            icon={<ArrowLeft />}
            onClick={() => navigate('/doctor/consultations')}
          >
            Back
          </Button>
          <Button
            variant="secondary"
            icon={<Save />}
            loading={saving}
            onClick={() => handleSave('Notes pending')}
          >
            Save Draft
          </Button>
          <Button
            icon={<Check />}
            loading={saving}
            onClick={() => handleSave('Completed')}
          >
            Complete Consultation
          </Button>
        </div>
      </div>

      {feedback && (
        <Feedback type="success" message={feedback} onClose={() => setFeedback('')} />
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <section className="rounded-[12px] border border-divider bg-white p-5">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              {existing ? `Consultation ${existing.id}` : 'New Consultation'}
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {!existing && !linkedAppointment && (
                <Select
                  label="Patient"
                  required
                  value={values.patientId}
                  error={errors.patientId}
                  onChange={(value) => updateField('patientId', value)}
                  options={patients.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))}
                  className="sm:col-span-2"
                />
              )}

              <InputField
                label="Consultation date"
                type="date"
                value={values.date}
                onChange={(value) => updateField('date', value)}
              />
              <Select
                label="Consultation type"
                value={values.type}
                onChange={(value) => updateField('type', value)}
                options={CONSULTATION_TYPES}
              />

              <InputField
                label="Chief complaint"
                required
                value={values.chiefComplaint}
                error={errors.chiefComplaint}
                onChange={(value) => updateField('chiefComplaint', value)}
                placeholder="e.g., Mild headaches for 1 week"
                className="sm:col-span-2"
              />

              <Textarea
                label="Symptoms"
                required
                rows={3}
                value={values.symptoms}
                error={errors.symptoms}
                onChange={(value) => updateField('symptoms', value)}
                placeholder="Describe onset, duration, and associated symptoms..."
                className="sm:col-span-2"
              />

              <InputField
                label="Vitals"
                value={values.vitals}
                onChange={(value) => updateField('vitals', value)}
                placeholder="BP 148/92 · HR 78 · Temp 36.7°C"
                className="sm:col-span-2"
              />

              <Textarea
                label="Examination findings"
                rows={3}
                value={values.examinationFindings}
                onChange={(value) => updateField('examinationFindings', value)}
                placeholder="Physical examination findings..."
                className="sm:col-span-2"
              />

              <Textarea
                label="Doctor notes"
                rows={3}
                value={values.doctorNotes}
                onChange={(value) => updateField('doctorNotes', value)}
                placeholder="Additional clinical notes or patient instructions..."
                className="sm:col-span-2"
              />
            </div>
          </section>

          <section
            ref={diagnosisSectionRef}
            className="rounded-[12px] border border-divider bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-section-heading font-semibold text-[#0F172A]">
                  Diagnosis &amp; Treatment Recording
                </h2>
                <p className="text-[12px] text-muted">
                  Record ICD-10 diagnosis, severity, treatment plan, and follow-up schedule.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ICD_SUGGESTIONS.slice(0, 3).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      updateField('diagnosis', item.label)
                      updateField('icdCode', item.code)
                    }}
                    className="rounded-full border border-divider bg-app-background px-2.5 py-1 text-[11px] font-medium text-body-text hover:border-primary hover:text-primary"
                  >
                    + {item.code}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InputField
                label="Primary Diagnosis"
                required
                value={values.diagnosis}
                error={errors.diagnosis}
                onChange={(value) => updateField('diagnosis', value)}
                placeholder="e.g., Essential hypertension (I10)"
                className="sm:col-span-2"
              />
              <InputField
                label="ICD-10 Code"
                value={values.icdCode}
                onChange={(value) => updateField('icdCode', value)}
                placeholder="e.g., I10"
              />
              <Select
                label="Severity"
                value={values.severity}
                onChange={(value) => updateField('severity', value)}
                options={SEVERITY_OPTIONS}
              />
              <Textarea
                label="Treatment Plan"
                required
                rows={3}
                value={values.treatmentPlan}
                error={errors.treatmentPlan}
                onChange={(value) => updateField('treatmentPlan', value)}
                placeholder="Medication strategy, lifestyle advice, and investigations..."
                className="sm:col-span-2"
              />
              <InputField
                label="Follow-up Date"
                type="date"
                value={values.followUpDate}
                onChange={(value) => updateField('followUpDate', value)}
              />
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section className="rounded-[12px] border border-divider bg-white p-5">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Consultation Status
            </h2>
            <dl className="mt-4 flex flex-col gap-3 text-[13px]">
              <div className="flex items-center justify-between">
                <dt className="text-muted">ID</dt>
                <dd className="font-semibold text-body-text">{existing?.id || 'New Draft'}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Status</dt>
                <dd>
                  <StatusBadge
                    showDot={false}
                    status={badge.status}
                    variant={badge.variant}
                    label={badge.label}
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Started</dt>
                <dd className="font-medium text-body-text">{values.startedAt}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Doctor</dt>
                <dd className="font-medium text-body-text">
                  {doctorShortName(user?.name || 'Dr. Kamal Silva')}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-col gap-2">
              <Button
                variant="secondary"
                icon={<Plus />}
                onClick={() =>
                  diagnosisSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }
              >
                Add Diagnosis
              </Button>
              <Button
                variant="secondary"
                icon={<Pill />}
                onClick={() =>
                  navigate(
                    existing?.prescriptionId
                      ? `/doctor/prescriptions/${existing.prescriptionId}`
                      : `/doctor/prescriptions?patientId=${values.patientId}&consultationId=${existing?.id || ''}`,
                  )
                }
              >
                {existing?.prescriptionId ? 'View Prescription' : 'Create Prescription'}
              </Button>
            </div>
          </section>

          <section className="rounded-[12px] border border-divider bg-white p-5">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Recent Consultations
            </h2>
            {patientRecentConsultations.length === 0 ? (
              <p className="mt-3 text-[13px] text-muted">No previous consultations for this patient.</p>
            ) : (
              <table className="mt-3 w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-table-header text-[12px] font-medium text-muted">
                    <th className="rounded-l-[6px] px-2.5 py-2">Date</th>
                    <th className="rounded-r-[6px] px-2.5 py-2">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {patientRecentConsultations.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => navigate(`/doctor/consultations/${item.id}`)}
                      className="cursor-pointer hover:bg-app-background"
                    >
                      <td className="px-2.5 py-2.5 whitespace-nowrap text-body-text">
                        {formatDisplayDate(item.date)}
                      </td>
                      <td className="px-2.5 py-2.5 text-muted">{item.chiefComplaint}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
