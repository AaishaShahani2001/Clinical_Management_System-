import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import { ConfirmationDialog } from '../../../components/common/Overlays.jsx'
import { localPhone, personName } from '../../../utils/fieldRules.js'
import { fetchPatientProfile, registerPatient, updatePatient } from '../../../services/patientService.js'
import { registrationSteps } from './data/registrationOptions.js'
import {
  clearDraft,
  createRegistration,
  formFromPatient,
  formatIntakeStamp,
  loadDraft,
  printIntakeSummary,
  saveDraft,
  validateStep,
} from './data/registrationForm.js'
import RegistrationStepper from './components/RegistrationStepper.jsx'
import Step1 from './components/Step1.jsx'
import Step2 from './components/Step2.jsx'
import Step3 from './components/Step3.jsx'
import Step4 from './components/Step4.jsx'
import SuccessDialog from './components/SuccessDialog.jsx'

function readInitial(patientId) {
  if (patientId) {
    return { form: createRegistration(), step: 0, restored: false, missing: false, loading: true }
  }
  const draft = loadDraft()
  if (draft) return { form: draft.form, step: draft.step, restored: true, missing: false, loading: false }
  return { form: createRegistration(), step: 0, restored: false, missing: false, loading: false }
}

function snapshot(form) {
  return {
    ...form,
    accommodations: { ...form.accommodations },
    conditionFlags: [...form.conditionFlags],
    medications: form.medications.map((row) => ({ ...row })),
    allergies: form.allergies.map((row) => ({ ...row })),
    alerts: form.alerts.map((alert) => ({ ...alert })),
    alertDraft: { ...form.alertDraft },
  }
}

export default function RegisterPatient() {
  const navigate = useNavigate()
  const { patientId } = useParams()
  const editing = Boolean(patientId)
  const [initial] = useState(() => readInitial(patientId))
  const [form, setForm] = useState(initial.form)
  const restored = initial.restored
  const [step, setStep] = useState(initial.step)
  const [errors, setErrors] = useState({})
  const [photoUrl, setPhotoUrl] = useState('')
  const [captureNote, setCaptureNote] = useState('')
  const [draftSavedAt, setDraftSavedAt] = useState('')
  const [draftError, setDraftError] = useState('')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [submitted, setSubmitted] = useState(null)
  const [successOpen, setSuccessOpen] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [printNote, setPrintNote] = useState('')
  const [loading, setLoading] = useState(initial.loading)
  const [missing, setMissing] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!photoUrl) return undefined
    return () => URL.revokeObjectURL(photoUrl)
  }, [photoUrl])

  useEffect(() => {
    if (!patientId) return undefined
    let cancelled = false
    setLoading(true)
    fetchPatientProfile(patientId)
      .then((patient) => {
        if (cancelled) return
        if (!patient) {
          setMissing(true)
        } else {
          setForm(formFromPatient(patient))
          setMissing(false)
        }
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setMissing(true)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [patientId])

  function updateField(field, value) {
    let nextValue = value
    if (field === 'firstName' || field === 'lastName' || field === 'proxyName') nextValue = personName(value)
    if (field === 'primaryPhone' || field === 'altPhone' || field === 'emergencyPhone' || field === 'proxySecondaryPhone') {
      nextValue = localPhone(value)
    }
    setForm((current) => ({ ...current, [field]: nextValue }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      if (field === 'medications') {
        Object.keys(next).forEach((key) => {
          if (key.startsWith('medication-')) delete next[key]
        })
      }
      if (field === 'allergies' || field === 'nkda') {
        Object.keys(next).forEach((key) => {
          if (key.startsWith('allergy-')) delete next[key]
        })
      }
      return next
    })
  }

  function setFieldError(field, message) {
    setErrors((current) => ({ ...current, [field]: message }))
  }

  function handlePhoto(file) {
    if (!file) {
      setCaptureNote('Camera capture is not available in this preview. Browse a photo instead.')
      setErrors((current) => {
        const next = { ...current }
        delete next.photoName
        return next
      })
      return
    }
    setCaptureNote('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFieldError('photoName', 'Use a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldError('photoName', 'Choose an image under 5 MB.')
      return
    }
    setPhotoUrl(URL.createObjectURL(file))
    updateField('photoName', file.name)
  }

  function rememberDraft(nextForm = form, nextStep = step) {
    try {
      saveDraft(nextForm, nextStep)
      setDraftSavedAt(formatIntakeStamp(new Date()))
      setDraftError('')
    } catch {
      setDraftError('This browser could not keep the draft.')
    }
  }

  function scrollIntake() {
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goNext() {
    const nextErrors = validateStep(step, form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => {
        document.querySelector('[aria-invalid="true"]')?.focus()
      })
      return
    }
    if (step < registrationSteps.length - 1) {
      if (!editing) rememberDraft(form, step + 1)
      setStep(step + 1)
      scrollIntake()
      return
    }
    for (let index = 0; index < registrationSteps.length; index += 1) {
      const stepErrors = validateStep(index, form)
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors)
        setStep(index)
        scrollIntake()
        return
      }
    }
    submitRegistration()
  }

  async function submitRegistration() {
    if (submitting) return
    setSubmitting(true)
    setSubmitError('')
    const payload = {
      ...form,
      confirmIntake: true,
    }
    const result = editing
      ? await updatePatient(patientId, payload)
      : await registerPatient(payload)
    setSubmitting(false)
    if (!result.ok) {
      const nextErrors = {}
      result.errors.forEach((item) => {
        if (item?.field) nextErrors[item.field] = item.message
      })
      setErrors(nextErrors)
      setSubmitError(result.message)
      return
    }
    if (!editing) clearDraft()
    setSubmitted(snapshot({ ...form, patientId: result.patient.id }))
    setForm((current) => ({ ...current, patientId: result.patient.id }))
    setSuccessOpen(true)
    setShowProfile(false)
    setPrintNote('')
  }

  function goBack() {
    setErrors({})
    setStep((current) => Math.max(0, current - 1))
    scrollIntake()
  }

  const listPath = '/receptionist/patients'

  function requestCancel() {
    if (JSON.stringify(form) === JSON.stringify(initial.form)) {
      navigate(editing ? listPath : '/receptionist')
      return
    }
    setCancelOpen(true)
  }

  function resetRegistration() {
    setPhotoUrl('')
    setCaptureNote('')
    setForm(createRegistration())
    setStep(0)
    setErrors({})
    setSubmitted(null)
    setSuccessOpen(false)
    setShowProfile(false)
    setDraftSavedAt('')
    setDraftError('')
    setPrintNote('')
    clearDraft()
    scrollIntake()
  }

  function printRecord(record) {
    const opened = printIntakeSummary(record)
    setPrintNote(opened ? '' : 'Allow pop-ups to print this summary.')
  }

  const current = registrationSteps[step]
  const finalLabel = editing ? 'Update Patient' : 'Register Patient'

  if (loading) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-body text-muted">Loading patient record...</p>
      </section>
    )
  }

  if (missing || !form) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <h1 className="text-main-heading font-semibold text-body-text">Patient not found</h1>
        <p className="mt-2 text-body text-muted">This patient is no longer in the front desk list.</p>
        <Link to={listPath} className="mt-4 inline-flex text-body font-semibold text-primary">Back to Patient List</Link>
      </section>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <div className={successOpen ? 'pointer-events-none blur-[1px] select-none' : ''} aria-hidden={successOpen || undefined}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <button
              type="button"
              onClick={requestCancel}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {editing ? 'Back to Patient List' : 'Back to Front Desk'}
            </button>
            <p className="mt-3 text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">Clinical intake registry</p>
            <h1 className="mt-1 text-main-heading font-semibold text-body-text">{editing ? 'Edit Patient' : 'Register New Patient'}</h1>
            <p className="mt-1 max-w-2xl text-body leading-6 text-muted">
              {editing
                ? `Update the details for ${form.patientId}. Saving changes the existing patient list record.`
                : 'Enter personal, contact, and clinical details. Saving adds this patient to the clinic directory.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-divider bg-white px-3 py-1 text-[12px] font-medium text-body-text">Front desk intake</span>
            <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] font-medium text-success">
              {draftSavedAt ? `Draft kept ${draftSavedAt}` : 'Draft stays on this screen'}
            </span>
          </div>
        </div>
        {restored && !draftSavedAt && !showProfile && (
          <p className="text-[13px] text-muted">A saved draft from this browser was restored.</p>
        )}
        {draftError && <p className="text-[13px] text-danger">{draftError}</p>}
        {submitError && <p className="text-[13px] text-danger">{submitError}</p>}

        {showProfile && submitted ? (
          <>
            <div className="rounded-[12px] border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[14px] leading-6 text-[#166534]">
              This profile shows the intake that was saved to the clinic directory.
            </div>
            <Step4 form={submitted} errors={{}} onChange={() => {}} onEdit={() => {}} locked />
            {printNote && <p className="text-[13px] text-danger">{printNote}</p>}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => navigate('/receptionist')}>Back to Front Desk</Button>
              <Button variant="secondary" onClick={() => printRecord(submitted)}>Print Summary & Wristband</Button>
              <Button onClick={resetRegistration}>Register Another Patient</Button>
            </div>
          </>
        ) : (
          <>
            <RegistrationStepper current={step} />
            <section className="grid gap-4 rounded-[12px] border border-divider bg-white p-4 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">Patient master ID</p>
                <p className="mt-1 text-[16px] font-semibold text-body-text">{form.patientId}</p>
                <p className="text-[12px] text-muted">{editing ? 'Existing patient ID' : 'Assigned when the record is saved'}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">Registration timestamp</p>
                <p className="mt-1 text-[14px] font-medium text-body-text">{formatIntakeStamp(form.registeredAt)}</p>
                <p className="text-[12px] text-muted">Started in this browser session</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">Intake desk</p>
                <p className="mt-1 text-[14px] font-medium text-body-text">Front Desk</p>
                <p className="text-[12px] text-muted">Receptionist registration</p>
              </div>
            </section>

            {step === 0 && (
              <Step1
                form={form}
                errors={errors}
                onChange={updateField}
                onPhoto={handlePhoto}
                photoUrl={photoUrl}
                captureNote={captureNote}
              />
            )}
            {step === 1 && <Step2 form={form} errors={errors} onChange={updateField} />}
            {step === 2 && <Step3 form={form} errors={errors} onChange={updateField} onFieldError={setFieldError} />}
            {step === 3 && <Step4 form={form} errors={errors} onChange={updateField} onEdit={setStep} />}

            <div className="flex flex-col gap-3 rounded-[12px] border border-divider bg-white px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {step === 0 ? (
                  <Button variant="secondary" onClick={requestCancel}>{editing ? 'Cancel' : 'Cancel Registration'}</Button>
                ) : (
                  <Button variant="secondary" icon={<ArrowLeft aria-hidden="true" />} onClick={goBack}>
                    <span className="sm:hidden">Back</span>
                    <span className="hidden sm:inline">{current.backLabel}</span>
                  </Button>
                )}
                {!editing && (
                  <Button variant="secondary" icon={<Save aria-hidden="true" />} onClick={() => rememberDraft()}>
                    Save Incomplete Draft
                  </Button>
                )}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <p className="text-[12px] text-muted sm:text-right">
                  Step {step + 1} of {registrationSteps.length}: {current.progress}
                </p>
                <Button onClick={goNext} disabled={submitting} loading={submitting && step === 3}>
                  <span className="sm:hidden">{step === 3 ? (submitting ? 'Saving...' : finalLabel) : 'Continue'}</span>
                  <span className="hidden sm:inline">{step === 3 ? (submitting ? 'Saving...' : finalLabel) : current.continueLabel}</span>
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <SuccessDialog
        form={successOpen ? submitted : null}
        editing={editing}
        note={printNote}
        onClose={() => setSuccessOpen(false)}
        onList={() => navigate(listPath)}
        onPrint={() => printRecord(submitted)}
        onAnother={resetRegistration}
      />

      <ConfirmationDialog
        isOpen={cancelOpen}
        title={editing ? 'Leave without updating?' : 'Leave registration?'}
        message={editing
          ? 'Changes on this form are not saved until you choose Update Patient.'
          : 'Save an incomplete draft if you want to continue later in this browser. Changes made after the last save will be lost.'}
        confirmText="Leave page"
        cancelText="Stay"
        onClose={() => setCancelOpen(false)}
        onConfirm={() => {
          setCancelOpen(false)
          navigate(editing ? listPath : '/receptionist')
        }}
      />
    </div>
  )
}
