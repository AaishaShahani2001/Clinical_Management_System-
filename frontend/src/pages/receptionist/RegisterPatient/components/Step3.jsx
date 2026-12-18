import { Activity, AlertTriangle, HeartPulse, Plus, Trash2 } from 'lucide-react'
import Button from '../../../../components/common/Button.jsx'
import Checkbox from '../../../../components/common/Checkbox.jsx'
import InputField from '../../../../components/common/InputField.jsx'
import Select from '../../../../components/common/Select.jsx'
import Textarea from '../../../../components/common/Textarea.jsx'
import {
  alertSeverityOptions,
  allergySeverityOptions,
  bloodGroupOptions,
  conditionSuggestions,
} from '../data/registrationOptions.js'
import { emptyAllergy, emptyAlertDraft, emptyMedication, toggleCondition } from '../data/registrationForm.js'
import FormCard from './FormCard.jsx'

const severityTone = {
  Low: 'border-input-border text-muted',
  Medium: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  High: 'border-[#FDBA74] bg-[#FFF7ED] text-[#C2410C]',
  Critical: 'border-[#FECACA] bg-danger-light text-danger',
}

export default function Step3({ form, errors, onChange, onFieldError }) {
  function updateMedication(index, field, value) {
    onChange('medications', form.medications.map((row, rowIndex) => (
      rowIndex === index ? { ...row, [field]: value } : row
    )))
  }

  function updateAllergy(index, field, value) {
    onChange('allergies', form.allergies.map((row, rowIndex) => (
      rowIndex === index ? { ...row, [field]: value } : row
    )))
  }

  function saveAlert() {
    const title = form.alertDraft.title.trim()
    if (!title) {
      onFieldError('alertDraft', 'Enter an alert title before saving it.')
      return
    }
    onChange('alerts', [
      ...form.alerts,
      {
        title,
        severity: form.alertDraft.severity,
        instructions: form.alertDraft.instructions.trim(),
      },
    ])
    onChange('alertDraft', emptyAlertDraft())
  }

  return (
    <div className="flex flex-col gap-4">
      <FormCard
        icon={<Activity aria-hidden="true" />}
        title="Basic Physiological & Blood Profile"
        subtitle="Optional measurements recorded at intake."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            id="blood-group"
            label="Blood Group & Rh Type"
            placeholder="Select Blood Group"
            options={bloodGroupOptions}
            value={form.bloodGroup}
            onChange={(value) => onChange('bloodGroup', value)}
          />
          <InputField
            id="height"
            label="Height (cm)"
            inputMode="decimal"
            placeholder="e.g., 175"
            value={form.heightCm}
            error={errors.heightCm}
            onChange={(value) => onChange('heightCm', value)}
          />
          <InputField
            id="weight"
            label="Weight (kg)"
            inputMode="decimal"
            placeholder="e.g., 72.5"
            value={form.weightKg}
            error={errors.weightKg}
            onChange={(value) => onChange('weightKg', value)}
          />
        </div>
      </FormCard>

      <FormCard
        icon={<HeartPulse aria-hidden="true" />}
        title="Existing Medical Conditions"
        subtitle="Chronic conditions, diagnoses, or an empty note if none are known."
      >
        <Textarea
          id="conditions"
          label="Conditions"
          rows={4}
          placeholder="Document chronic or active diagnoses."
          value={form.conditions}
          onChange={(value) => onChange('conditions', value)}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {conditionSuggestions.map((label) => {
            const selected = form.conditionFlags.includes(label)
            return (
              <button
                key={label}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  const next = toggleCondition(form, label)
                  onChange('conditionFlags', next.conditionFlags)
                  onChange('conditions', next.conditions)
                }}
                className={`rounded-full border px-3 py-1 text-[12px] font-medium ${selected ? 'border-primary bg-primary-light text-primary' : 'border-divider bg-white text-muted hover:text-body-text'}`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </FormCard>

      <FormCard
        icon={<Activity aria-hidden="true" />}
        title="Previous Surgeries & Major Procedures"
        subtitle="Prior operations, implants, or hospital procedures."
        action={(
          <Checkbox
            label="No prior surgeries"
            checked={form.noSurgeries}
            onChange={(checked) => onChange('noSurgeries', checked)}
          />
        )}
      >
        <Textarea
          id="surgeries"
          label="Procedures"
          rows={3}
          disabled={form.noSurgeries}
          placeholder="Example: Appendectomy, 2018."
          value={form.noSurgeries ? '' : form.surgeries}
          onChange={(value) => onChange('surgeries', value)}
        />
      </FormCard>

      <FormCard
        icon={<Plus aria-hidden="true" />}
        title="Current Prescriptions & Active Medications"
        subtitle="Medications the patient is taking now."
        action={(
          <Button
            variant="secondary"
            icon={<Plus aria-hidden="true" />}
            onClick={() => onChange('medications', [...form.medications, emptyMedication()])}
          >
            Add Medication
          </Button>
        )}
      >
        <div className="flex flex-col gap-4">
          {form.medications.map((row, index) => (
            <div key={`medication-${index}`} className="grid gap-3 rounded-[10px] border border-divider p-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
              <InputField
                label="Medication Name"
                placeholder="e.g., Metformin"
                value={row.name}
                error={errors[`medication-${index}-name`]}
                onChange={(value) => updateMedication(index, 'name', value)}
              />
              <InputField
                label="Dosage"
                placeholder="e.g., 500 mg"
                value={row.dosage}
                onChange={(value) => updateMedication(index, 'dosage', value)}
              />
              <InputField
                label="Frequency & Timing"
                placeholder="e.g., Twice daily"
                value={row.frequency}
                onChange={(value) => updateMedication(index, 'frequency', value)}
              />
              <InputField
                label="Special Directions"
                placeholder="e.g., Take after food"
                value={row.directions}
                onChange={(value) => updateMedication(index, 'directions', value)}
              />
              <button
                type="button"
                aria-label={`Remove medication ${index + 1}`}
                disabled={form.medications.length === 1}
                onClick={() => onChange('medications', form.medications.filter((_, rowIndex) => rowIndex !== index))}
                className="mb-1 self-end rounded-[6px] p-2 text-muted hover:bg-danger-light hover:text-danger disabled:opacity-40"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </FormCard>

      <FormCard
        icon={<AlertTriangle aria-hidden="true" />}
        title="Known Allergies & Adverse Reactions"
        subtitle="Drug, food, and environmental reactions."
        tone="warning"
        iconClass="bg-[#FFFBEB] text-[#B45309]"
        action={(
          <Checkbox
            label="No known allergies"
            checked={form.nkda}
            onChange={(checked) => onChange('nkda', checked)}
          />
        )}
      >
        <div className={`flex flex-col gap-4 ${form.nkda ? 'pointer-events-none opacity-50' : ''}`}>
          {form.allergies.map((row, index) => (
            <div key={`allergy-${index}`} className="grid gap-3 rounded-[10px] border border-[#FDE68A] p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_160px_auto]">
              <InputField
                label="Allergen / Substance"
                placeholder="e.g., Penicillin"
                value={row.substance}
                error={errors[`allergy-${index}-substance`]}
                onChange={(value) => updateAllergy(index, 'substance', value)}
              />
              <InputField
                label="Allergy Classification"
                placeholder="e.g., Drug"
                value={row.classification}
                onChange={(value) => updateAllergy(index, 'classification', value)}
              />
              <InputField
                label="Observed Reaction / Symptoms"
                placeholder="e.g., Rash"
                value={row.reaction}
                onChange={(value) => updateAllergy(index, 'reaction', value)}
              />
              <Select
                label="Severity"
                options={allergySeverityOptions}
                value={row.severity}
                onChange={(value) => updateAllergy(index, 'severity', value)}
              />
              <button
                type="button"
                aria-label={`Remove allergy ${index + 1}`}
                disabled={form.allergies.length === 1}
                onClick={() => onChange('allergies', form.allergies.filter((_, rowIndex) => rowIndex !== index))}
                className="mb-1 self-end rounded-[6px] p-2 text-muted hover:bg-danger-light hover:text-danger disabled:opacity-40"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
          <Button
            variant="secondary"
            icon={<Plus aria-hidden="true" />}
            onClick={() => onChange('allergies', [...form.allergies, emptyAllergy()])}
          >
            Add Allergy
          </Button>
        </div>
      </FormCard>

      <FormCard
        icon={<HeartPulse aria-hidden="true" />}
        title="Other Relevant Medical History & Hereditary Factors"
        subtitle="Family history, implants, devices, or other notes for the care team."
      >
        <Textarea
          id="history"
          label="History"
          rows={4}
          placeholder="Family cardiac history, implants, pregnancy status, or other relevant notes."
          value={form.history}
          onChange={(value) => onChange('history', value)}
        />
      </FormCard>

      <FormCard
        icon={<AlertTriangle aria-hidden="true" />}
        title="Critical Alerts & Clinical Directives"
        subtitle="Flags that should be visible with this intake preview."
        tone="danger"
        iconClass="bg-danger-light text-danger"
      >
        {form.alerts.length === 0 ? (
          <p className="mb-4 rounded-[8px] bg-app-background px-3 py-2 text-[13px] text-muted">No critical alerts have been added.</p>
        ) : (
          <ul className="mb-4 flex flex-col gap-2">
            {form.alerts.map((alert, index) => (
              <li key={`${alert.title}-${index}`} className="flex items-start justify-between gap-3 rounded-[10px] border border-[#FECACA] bg-[#FFF7F7] px-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-body-text">{alert.title}</p>
                  <p className="text-[12px] font-semibold text-danger">{alert.severity}</p>
                  {alert.instructions && <p className="mt-1 text-[13px] text-muted">{alert.instructions}</p>}
                </div>
                <button
                  type="button"
                  aria-label={`Remove alert ${alert.title}`}
                  onClick={() => onChange('alerts', form.alerts.filter((_, rowIndex) => rowIndex !== index))}
                  className="rounded-[6px] p-2 text-muted hover:bg-white hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="grid gap-4 rounded-[10px] border border-[#FECACA] p-3">
          <InputField
            id="alert-title"
            label="Critical Alert Title"
            placeholder="e.g., Severe latex allergy"
            value={form.alertDraft.title}
            error={errors.alertDraft}
            onChange={(value) => onChange('alertDraft', { ...form.alertDraft, title: value })}
          />
          <div>
            <p className="text-[13px] font-medium text-body-text">Alert Severity Level</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {alertSeverityOptions.map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-pressed={form.alertDraft.severity === level}
                  onClick={() => onChange('alertDraft', { ...form.alertDraft, severity: level })}
                  className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${form.alertDraft.severity === level ? severityTone[level] : 'border-divider text-muted'}`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
          <Textarea
            id="alert-instructions"
            label="Alert Description & Emergency Instructions"
            rows={3}
            placeholder="What should the front desk or care team do if this alert applies?"
            value={form.alertDraft.instructions}
            onChange={(value) => onChange('alertDraft', { ...form.alertDraft, instructions: value })}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => onChange('alertDraft', emptyAlertDraft())}>Clear</Button>
            <Button onClick={saveAlert}>Save Alert</Button>
          </div>
        </div>
      </FormCard>
    </div>
  )
}
