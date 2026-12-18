import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Pencil, Plus, Save, Send, Trash2 } from 'lucide-react'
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
import {
  COMMON_MEDICINES,
  MEDICINE_FORMS,
  MEDICINE_FREQUENCIES,
  MEDICINE_ROUTES,
} from '../../features/clinical/mockClinicalData.js'
import useClinical from '../../features/clinical/useClinical.js'
import useAuth from '../../hooks/useAuth.js'

const emptyMedicineDraft = {
  id: '',
  name: '',
  dosage: '',
  form: 'Tablet',
  frequency: 'Once daily',
  duration: '30 days',
  route: 'Oral',
  quantity: '30',
  instructions: '',
}

export default function DoctorPrescriptionsPage() {
  const { rxId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { patients, consultations, prescriptions, savePrescription } = useClinical()

  const existing = rxId ? prescriptions.find((item) => item.id === rxId) : null
  const paramPatientId = searchParams.get('patientId')
  const paramConsultId = searchParams.get('consultationId')

  const defaultPatientId =
    existing?.patientId || paramPatientId || patients[0]?.id || 'P-1042'
  const defaultConsultId =
    existing?.consultationId ||
    paramConsultId ||
    consultations.find((c) => c.patientId === defaultPatientId)?.id ||
    ''

  const [patientId, setPatientId] = useState(defaultPatientId)
  const [consultationId, setConsultationId] = useState(defaultConsultId)
  const [diagnosis, setDiagnosis] = useState(existing?.diagnosis || 'Hypertension')
  const [notes, setNotes] = useState(
    existing?.notes || 'Reduce salt, recheck BP in 4 weeks.',
  )
  const [medicines, setMedicines] = useState(() => existing?.medicines || [])
  const [status, setStatus] = useState(existing?.status || 'Draft')
  const [medicineFormOpen, setMedicineFormOpen] = useState(false)
  const [medDraft, setMedDraft] = useState(emptyMedicineDraft)
  const [medErrors, setMedErrors] = useState({})
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)

  const activePatient = patients.find((p) => p.id === patientId)
  const patientConsults = useMemo(
    () => consultations.filter((c) => c.patientId === patientId),
    [consultations, patientId],
  )

  function openNewMedicineForm() {
    setMedDraft(emptyMedicineDraft)
    setMedErrors({})
    setMedicineFormOpen(true)
  }

  function openEditMedicineForm(med) {
    setMedDraft({ ...med })
    setMedErrors({})
    setMedicineFormOpen(true)
  }

  function validateMedicine(draft) {
    const errors = {}
    if (!draft.name.trim()) errors.name = 'Medicine name is required'
    if (!draft.dosage.trim()) errors.dosage = 'Dosage is required'
    if (!draft.frequency.trim()) errors.frequency = 'Frequency is required'
    if (!draft.duration.trim()) errors.duration = 'Duration is required'
    if (!draft.instructions.trim()) errors.instructions = 'Instructions are required'
    return errors
  }

  function handleSaveMedicine(event) {
    event?.preventDefault()
    const nextErrors = validateMedicine(medDraft)
    setMedErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const item = {
      ...medDraft,
      id: medDraft.id || `MED-${Date.now()}`,
      name: medDraft.name.trim(),
      dosage: medDraft.dosage.trim(),
      duration: medDraft.duration.trim(),
      quantity: medDraft.quantity.trim() || '1',
      instructions: medDraft.instructions.trim(),
    }

    setMedicines((current) => {
      const exists = current.some((m) => m.id === item.id)
      return exists ? current.map((m) => (m.id === item.id ? item : m)) : [...current, item]
    })

    setMedicineFormOpen(false)
    setFeedback(`${item.name} saved to prescription.`)
  }

  function removeMedicine(id) {
    setMedicines((current) => current.filter((m) => m.id !== id))
  }

  async function handlePersistPrescription(nextStatus) {
    if (medicines.length === 0) {
      setFeedback('Add at least one medicine before saving or issuing a prescription.')
      return
    }
    setSaving(true)
    const linkedConsult = consultations.find((c) => c.id === consultationId)
    const saved = await savePrescription({
      ...(existing ? { id: existing.id } : {}),
      patientId,
      patientName: activePatient?.name || existing?.patientName || 'Patient',
      consultationId: consultationId || null,
      doctorId: user?.id || 'DOC-001',
      doctorName: user?.name || 'Dr. Kamal Silva',
      date: existing?.date || new Date().toISOString().slice(0, 10),
      diagnosis: linkedConsult?.diagnosis || diagnosis,
      notes,
      medicines,
      status: nextStatus,
    })
    setSaving(false)
    setStatus(saved.status)
    setFeedback(
      nextStatus === 'Active'
        ? `Prescription ${saved.id} issued to patient portal.`
        : `Draft ${saved.id} saved.`,
    )
    if (!existing && saved?.id) {
      navigate(`/doctor/prescriptions/${saved.id}`, { replace: true })
    }
  }

  if (medicineFormOpen) {
    const dosageValid = medDraft.dosage.trim().length > 0
    const frequencyValid = medDraft.frequency.trim().length > 0

    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-main-heading font-semibold text-[#0F172A]">
              Medicine Details Form
            </h1>
            <p className="mt-1 text-body text-muted">
              Medicine name, dosage, frequency and instructions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setMedicineFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveMedicine}>Save Medicine</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <form
            onSubmit={handleSaveMedicine}
            className="rounded-[12px] border border-divider bg-white p-5 xl:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">Add Medicine</h2>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_MEDICINES.slice(0, 4).map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setMedDraft((prev) => ({ ...preset, id: prev.id }))
                    }
                    className="rounded-full border border-divider bg-app-background px-2.5 py-1 text-[11px] font-medium text-body-text hover:border-primary hover:text-primary"
                  >
                    + {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InputField
                label="Medicine name"
                required
                value={medDraft.name}
                error={medErrors.name}
                onChange={(v) => setMedDraft((prev) => ({ ...prev, name: v }))}
                placeholder="e.g., Amlodipine"
                className="sm:col-span-2"
              />

              <InputField
                label="Dosage / strength"
                required
                value={medDraft.dosage}
                error={medErrors.dosage}
                onChange={(v) => setMedDraft((prev) => ({ ...prev, dosage: v }))}
                placeholder="5 mg"
              />
              <Select
                label="Form"
                value={medDraft.form}
                onChange={(v) => setMedDraft((prev) => ({ ...prev, form: v }))}
                options={MEDICINE_FORMS}
              />

              <Select
                label="Frequency"
                required
                value={medDraft.frequency}
                error={medErrors.frequency}
                onChange={(v) => setMedDraft((prev) => ({ ...prev, frequency: v }))}
                options={MEDICINE_FREQUENCIES}
              />
              <InputField
                label="Duration"
                required
                value={medDraft.duration}
                error={medErrors.duration}
                onChange={(v) => setMedDraft((prev) => ({ ...prev, duration: v }))}
                placeholder="30 days"
              />

              <Select
                label="Route"
                value={medDraft.route}
                onChange={(v) => setMedDraft((prev) => ({ ...prev, route: v }))}
                options={MEDICINE_ROUTES}
              />
              <InputField
                label="Quantity"
                value={medDraft.quantity}
                onChange={(v) => setMedDraft((prev) => ({ ...prev, quantity: v }))}
                placeholder="30"
              />

              <Textarea
                label="Instructions"
                required
                rows={3}
                value={medDraft.instructions}
                error={medErrors.instructions}
                onChange={(v) => setMedDraft((prev) => ({ ...prev, instructions: v }))}
                placeholder="Take after breakfast with water."
                className="sm:col-span-2"
              />
            </div>
          </form>

          <div className="flex flex-col gap-4">
            <section className="rounded-[12px] border border-divider bg-white p-5">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">
                Validation States
              </h2>
              <div className="mt-4 flex flex-col gap-3">
                <InputField
                  label="Dosage"
                  readOnly
                  value={medDraft.dosage}
                  error={!dosageValid ? 'Dosage is required' : undefined}
                  success={dosageValid}
                  helperText={dosageValid ? 'Looks good' : undefined}
                  placeholder="Enter dosage..."
                />
                <InputField
                  label="Frequency"
                  readOnly
                  value={medDraft.frequency}
                  error={!frequencyValid ? 'Frequency is required' : undefined}
                  success={frequencyValid}
                  helperText={frequencyValid ? 'Looks good' : undefined}
                />
              </div>
            </section>

            <section className="rounded-[12px] border border-divider bg-white p-5">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">Medicines Added</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="bg-table-header text-[12px] font-medium text-muted">
                      <th className="rounded-l-[6px] px-2.5 py-2">Medicine</th>
                      <th className="px-2.5 py-2">Dosage</th>
                      <th className="px-2.5 py-2">Frequency</th>
                      <th className="rounded-r-[6px] px-2.5 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {medicines.map((med) => (
                      <tr key={med.id}>
                        <td className="px-2.5 py-2.5 font-medium text-body-text">{med.name}</td>
                        <td className="px-2.5 py-2.5 text-body-text">{med.dosage}</td>
                        <td className="px-2.5 py-2.5 text-muted">{med.frequency}</td>
                        <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditMedicineForm(med)}
                            aria-label={`Edit ${med.name}`}
                            className="mr-1 inline-flex size-7 items-center justify-center rounded text-primary hover:bg-primary-light"
                          >
                            <Pencil aria-hidden="true" className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeMedicine(med.id)}
                            aria-label={`Remove ${med.name}`}
                            className="inline-flex size-7 items-center justify-center rounded text-danger hover:bg-danger-light"
                          >
                            <Trash2 aria-hidden="true" className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {medicines.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-2.5 py-4 text-center text-muted">
                          No medicines added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>
    )
  }

  const badge = getStatusBadgeProps(status)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">
            Prescription Creation &amp; Details
          </h1>
          <p className="mt-1 text-body text-muted">
            {activePatient?.name || 'Patient'} · {patientId}
            {consultationId ? ` · ${consultationId}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            icon={<Save />}
            loading={saving}
            onClick={() => handlePersistPrescription('Draft')}
          >
            Save Draft
          </Button>
          <Button
            icon={<Send />}
            loading={saving}
            onClick={() => handlePersistPrescription('Active')}
          >
            Issue Prescription
          </Button>
        </div>
      </div>

      {feedback && (
        <Feedback
          type={medicines.length === 0 ? 'warning' : 'success'}
          message={feedback}
          onClose={() => setFeedback('')}
        />
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-[12px] border border-divider bg-white p-5 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Create Prescription
            </h2>
            {!existing && (
              <div className="flex flex-wrap gap-2">
                <Select
                  aria-label="Select patient"
                  value={patientId}
                  onChange={(value) => {
                    setPatientId(value)
                    const firstCn = consultations.find((c) => c.patientId === value)
                    setConsultationId(firstCn?.id || '')
                    if (firstCn?.diagnosis) setDiagnosis(firstCn.diagnosis)
                  }}
                  options={patients.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))}
                  className="w-52"
                />
                <Select
                  aria-label="Link consultation"
                  value={consultationId}
                  onChange={setConsultationId}
                  placeholder="No linked consultation"
                  options={patientConsults.map((c) => ({
                    value: c.id,
                    label: `${c.id} · ${c.chiefComplaint}`,
                  }))}
                  className="w-52"
                />
              </div>
            )}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-table-header text-[12px] font-medium text-muted">
                  <th className="rounded-l-[6px] px-3 py-2.5">Medicine</th>
                  <th className="px-3 py-2.5">Dosage</th>
                  <th className="px-3 py-2.5">Frequency</th>
                  <th className="px-3 py-2.5">Duration</th>
                  <th className="px-3 py-2.5">Instructions</th>
                  <th className="rounded-r-[6px] px-3 py-2.5 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {medicines.map((med) => (
                  <tr key={med.id}>
                    <td className="px-3 py-3 font-medium text-body-text">{med.name}</td>
                    <td className="px-3 py-3 text-body-text">{med.dosage}</td>
                    <td className="px-3 py-3 text-body-text">{med.frequency}</td>
                    <td className="px-3 py-3 text-body-text">{med.duration}</td>
                    <td className="px-3 py-3 text-muted">{med.instructions}</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={`Edit ${med.name}`}
                        onClick={() => openEditMedicineForm(med)}
                        className="mr-1 inline-flex size-7 items-center justify-center rounded text-primary hover:bg-primary-light"
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${med.name}`}
                        onClick={() => removeMedicine(med.id)}
                        className="inline-flex size-7 items-center justify-center rounded text-danger hover:bg-danger-light"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {medicines.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-muted">
                      No medicines added yet. Click &ldquo;+ Add Medicine&rdquo; below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" icon={<Plus />} onClick={openNewMedicineForm}>
              Add Medicine
            </Button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-divider pt-4 sm:grid-cols-2">
            <InputField
              label="Primary Diagnosis"
              value={diagnosis}
              onChange={setDiagnosis}
              placeholder="e.g., Hypertension"
            />
            <Textarea
              label="Prescription Notes"
              rows={2}
              value={notes}
              onChange={setNotes}
              placeholder="Dietary advice, follow-up instructions..."
            />
          </div>
        </section>

        <section className="rounded-[12px] border border-divider bg-white p-5">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">
            Prescription Details
          </h2>
          <dl className="mt-4 flex flex-col gap-3 text-[13px]">
            <div className="flex items-center justify-between">
              <dt className="text-muted">Rx ID</dt>
              <dd className="font-semibold text-body-text">
                {existing?.id || 'New Prescription'}
                {status === 'Draft' ? ' (draft)' : ''}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Patient</dt>
              <dd className="font-medium text-body-text">{activePatient?.name || patientId}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Doctor</dt>
              <dd className="font-medium text-body-text">
                {doctorShortName(user?.name || 'Dr. Kamal Silva')}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Date</dt>
              <dd className="font-medium text-body-text">
                {formatDisplayDate(existing?.date || new Date().toISOString().slice(0, 10))}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Medicines</dt>
              <dd className="font-semibold text-body-text">{medicines.length}</dd>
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
          </dl>

          <p className="mt-4 border-t border-divider pt-3 text-[13px] leading-5 text-muted">
            {notes || 'No special notes added.'}
          </p>
        </section>
      </div>
    </div>
  )
}
