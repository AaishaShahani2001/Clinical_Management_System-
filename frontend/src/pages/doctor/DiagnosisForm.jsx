import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'
import Select from '../../components/common/Select.jsx'
import Textarea from '../../components/common/Textarea.jsx'
import Card from '../../components/project-specific/Card.jsx'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'
import { emptyDiagnosis } from '../../data/mockData.js'

export default function DiagnosisForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getConsultation, saveDiagnosis } = useClinic()
  const consultation = getConsultation(id)
  const [form, setForm] = useState(() => ({ ...emptyDiagnosis, ...(consultation?.diagnosis ?? {}) }))
  const [errors, setErrors] = useState({})
  if (!consultation) return <Navigate to="/doctor/consultations" replace />
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  function save() {
    const e = {}
    if (!form.primary.trim()) e.primary = 'Primary diagnosis is required.'
    if (!form.icd10.trim()) e.icd10 = 'ICD-10 code is required.'
    if (!form.treatment.trim()) e.treatment = 'Treatment is required.'
    setErrors(e)
    if (Object.keys(e).length) return toast.error('Please fix the highlighted fields.')
    saveDiagnosis(id, form)
    toast.success('Diagnosis & treatment saved')
    navigate(`/doctor/consultations/${id}`)
  }

  return (
    <>
      <PageHeader
        title="Diagnosis & Treatment Recording" subtitle={`Consultation ${id} · ${consultation.patient}`}
        actions={<>
          <Button variant="secondary" onClick={() => navigate(`/doctor/consultations/${id}`)}>Cancel</Button>
          <Button onClick={save}>Save Diagnosis &amp; Treatment</Button>
        </>}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Diagnosis">
          <div className="space-y-4">
            <InputField label="Primary diagnosis" required value={form.primary} onChange={set('primary')} error={errors.primary} />
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField label="ICD-10 code" required value={form.icd10} onChange={set('icd10')} error={errors.icd10} placeholder="e.g. I10" />
              <Select label="Diagnosis type" value={form.type} onChange={set('type')} options={['Provisional', 'Confirmed', 'Differential']} />
              <Select label="Severity" value={form.severity} onChange={set('severity')} options={['Mild', 'Moderate', 'Severe']} />
              <Select label="Status" value={form.status} onChange={set('status')} options={['Active', 'Resolved', 'Chronic']} />
            </div>
            <Textarea label="Clinical notes" value={form.clinicalNotes} onChange={set('clinicalNotes')} rows={4} />
          </div>
        </Card>
        <Card title="Treatment Plan">
          <div className="space-y-4">
            <InputField label="Treatment" required value={form.treatment} onChange={set('treatment')} error={errors.treatment} />
            <InputField label="Tests / procedures" value={form.tests} onChange={set('tests')} />
            <Textarea label="Advice" value={form.advice} onChange={set('advice')} rows={4} />
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField label="Follow-up date" value={form.followUpDate} onChange={set('followUpDate')} placeholder="30 Dec 2026" />
              <Select label="Referral" value={form.referral} onChange={set('referral')} options={['None', 'Cardiology', 'Endocrinology', 'Neurology', 'Dermatology', 'Orthopedics']} />
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
