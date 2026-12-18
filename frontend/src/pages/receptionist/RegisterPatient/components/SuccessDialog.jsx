import { Check, X } from 'lucide-react'
import Button from '../../../../components/common/Button.jsx'
import { fullName, patientAge } from '../data/registrationForm.js'

export default function SuccessDialog({ form, editing = false, onClose, onList, onPrint, onAnother, note }) {
  if (!form) return null
  const age = patientAge(form.dateOfBirth)
  const name = fullName(form) || 'New patient'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="intake-success-title"
        className="relative w-full max-w-md rounded-[16px] bg-white p-6 shadow-xl"
      >
        <button
          type="button"
          aria-label="Close confirmation"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-[6px] p-1 text-muted hover:bg-app-background hover:text-body-text"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-[#DCFCE7] text-success">
          <Check className="size-7" aria-hidden="true" />
        </div>
        <p className="mt-4 text-center text-[11px] font-semibold tracking-[0.14em] text-success uppercase">
          {editing ? 'Patient updated' : 'Patient registered'}
        </p>
        <h2 id="intake-success-title" className="mt-1 text-center text-page-title font-semibold text-body-text">
          {editing ? 'Patient details updated' : 'Patient added to the list'}
        </h2>
        <p className="mt-2 text-center text-[13px] leading-5 text-muted">
          {editing
            ? 'The patient list now shows these details. The patient ID is unchanged.'
            : 'This patient is now on the front desk patient list in this browser.'}
        </p>
        <div className="mt-4 flex items-center gap-3 rounded-[10px] border border-divider p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-light text-[13px] font-semibold text-primary">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-body-text">{name}</p>
            <p className="truncate text-[12px] text-muted">{form.patientId}</p>
            <p className="truncate text-[12px] text-muted">
              {form.dateOfBirth || 'Date of birth not provided'}
              {age ? ` · ${age.label}` : ''}
            </p>
          </div>
          <span className="ml-auto shrink-0 rounded-full bg-[#DCFCE7] px-2 py-1 text-[11px] font-semibold text-success">
            On the list
          </span>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <Button className="w-full" onClick={onList}>Back to Patient List</Button>
          <Button variant="secondary" className="w-full" onClick={onPrint}>Print Summary & Wristband</Button>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={onAnother}
            className="mt-3 w-full text-center text-[13px] font-semibold text-primary hover:underline"
          >
            Register Another Patient
          </button>
        )}
        {note && <p className="mt-3 text-center text-[13px] text-danger">{note}</p>}
      </div>
    </div>
  )
}
