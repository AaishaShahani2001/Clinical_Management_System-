import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import Textarea from '../../components/common/Textarea.jsx'
import Card from '../../components/project-specific/Card.jsx'
import DetailList from '../../components/project-specific/DetailList.jsx'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import SimpleTable from '../../components/project-specific/SimpleTable.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'
import { statusVariant } from '../../utils/helpers.js'

const TYPES = ['New visit', 'Follow-up', 'Review', 'Emergency']

/** Route /doctor/consultations/new  -> pick a patient appointment, then create.
 *  Route /doctor/consultations/:id  -> edit the consultation. */
export default function ConsultationForm() {
  const { id } = useParams()
  return id === 'new' ? <NewConsultation /> : <EditConsultation key={id} id={id} />
}

function NewConsultation() {
  const navigate = useNavigate()
  const { appointments, startConsultation } = useClinic()
  const open = appointments.filter((a) => ['Scheduled', 'Checked in'].includes(a.status) && a.date === '02 Dec 2026')
  const [apptId, setApptId] = useState(open[0]?.id ?? '')

  function create() {
    const appt = appointments.find((a) => a.id === apptId)
    if (!appt) return toast.error('Select an appointment first.')
    navigate(`/doctor/consultations/${startConsultation(appt, 'Dr. N. Perera')}`, { replace: true })
  }

  return (
    <>
      <PageHeader title="Consultation Creation & Management" subtitle="Start a new consultation from today's appointments" />
      <Card title="New Consultation" className="max-w-xl">
        {open.length === 0 ? (
          <p className="text-body text-muted">There are no scheduled or checked-in appointments for today.</p>
        ) : (
          <div className="space-y-4">
            <Select label="Appointment" value={apptId} onChange={setApptId} options={open.map((a) => ({ value: a.id, label: `${a.id} · ${a.patient} · ${a.time}` }))} />
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => navigate('/doctor/consultations')}>Cancel</Button>
              <Button onClick={create}>Start Consultation</Button>
            </div>
          </div>
        )}
      </Card>
    </>
  )
}

function EditConsultation({ id }) {
  const navigate = useNavigate()
  const { getConsultation, saveConsultationForm, setConsultationStatus, history } = useClinic()
  const consultation = getConsultation(id)
  const [form, setForm] = useState(consultation?.form)
  const [errors, setErrors] = useState({})

  const recent = useMemo(
    () => history.filter((h) => h.patientId === consultation?.patientId).slice(0, 3),
    [history, consultation?.patientId],
  )
  if (!consultation || !form) return <Navigate to="/doctor/consultations" replace />
  const locked = ['Completed', 'Cancelled'].includes(consultation.status)
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  function saveDraft() {
    saveConsultationForm(id, form)
    toast.success('Draft saved')
  }

  function complete() {
    const e = {}
    if (!form.chiefComplaint.trim()) e.chiefComplaint = 'Chief complaint is required.'
    if (!form.symptoms.trim()) e.symptoms = 'Symptoms are required.'
    setErrors(e)
    if (Object.keys(e).length) return toast.error('Please complete the required fields.')
    saveConsultationForm(id, form)
    if (consultation.diagnosis?.primary) {
      setConsultationStatus(id, 'Completed')
      toast.success(`${id} completed`)
      navigate('/doctor/consultations')
    } else {
      setConsultationStatus(id, 'Notes pending')
      toast.warn('No diagnosis recorded yet – marked as "Notes pending".')
      navigate(`/doctor/consultations/${id}/diagnosis`)
    }
  }

  return (
    <>
      <PageHeader
        title="Consultation Creation & Management" subtitle={`${consultation.patient} · ${consultation.patientId} · ${consultation.appointmentId ?? 'Walk-in'}`}
        actions={<>
          <Button variant="secondary" onClick={saveDraft} disabled={locked}>Save Draft</Button>
          <Button onClick={complete} disabled={locked}>Complete Consultation</Button>
        </>}
      />
      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <Card title="New Consultation">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField label="Consultation date" value={form.date} onChange={set('date')} readOnly />
              <Select label="Consultation type" value={form.type} onChange={set('type')} options={TYPES} disabled={locked} />
            </div>
            <InputField label="Chief complaint" required value={form.chiefComplaint} onChange={set('chiefComplaint')} error={errors.chiefComplaint} readOnly={locked} />
            <Textarea label="Symptoms" required value={form.symptoms} onChange={set('symptoms')} error={errors.symptoms} rows={4} readOnly={locked} />
            <InputField label="Vitals" value={form.vitals} onChange={set('vitals')} placeholder="BP · HR · Temp" readOnly={locked} />
            <Textarea label="Examination findings" value={form.findings} onChange={set('findings')} rows={4} readOnly={locked} />
            <Textarea label="Doctor notes" value={form.notes} onChange={set('notes')} rows={4} readOnly={locked} />
          </div>
        </Card>

        <div className="space-y-5">
          <Card title="Consultation Status">
            <DetailList items={[
              ['ID', consultation.id],
              ['Status', <StatusBadge key="s" label={consultation.status} variant={statusVariant(consultation.status)} showDot={false} />],
              ['Started', consultation.started.split('· ')[1]],
              ['Doctor', consultation.doctor],
            ]} />
            <Button variant="secondary" className="mt-5" onClick={() => { saveConsultationForm(id, form); navigate(`/doctor/consultations/${id}/diagnosis`) }}>
              {consultation.diagnosis?.primary ? 'Edit Diagnosis' : 'Add Diagnosis'}
            </Button>
          </Card>
          <Card title="Recent Consultations">
            <SimpleTable
              rowKey={(r) => r.id} rows={recent} empty="No previous consultations."
              columns={[{ key: 'date', header: 'Date' }, { key: 'reason', header: 'Reason', render: (r) => r.reason ?? r.complaint }]}
            />
          </Card>
        </div>
      </div>
    </>
  )
}
