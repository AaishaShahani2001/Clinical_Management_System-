import Checkbox from '../../../../components/common/Checkbox.jsx'
import {
  displayValue,
  filledAllergies,
  filledMedications,
  fullName,
  patientAge,
  selectedAccommodations,
} from '../data/registrationForm.js'

function SummaryCard({ index, title, onEdit, locked, children }) {
  return (
    <section className="rounded-[12px] border border-divider bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-divider px-4 py-4 sm:px-5">
        <h2 className="text-section-heading font-semibold text-body-text">{index}. {title}</h2>
        {!locked && (
          <button type="button" onClick={onEdit} className="text-[13px] font-semibold text-primary hover:underline">
            Edit
          </button>
        )}
      </div>
      <dl className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">{children}</dl>
    </section>
  )
}

function Item({ label, value, wide = false }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="mt-1 text-[14px] font-medium break-words text-body-text">{value}</dd>
    </div>
  )
}

export default function Step4({ form, errors, onChange, onEdit, locked = false }) {
  const age = patientAge(form.dateOfBirth)
  const medications = filledMedications(form)
  const allergies = filledAllergies(form)
  const accommodations = selectedAccommodations(form)
  const address = [form.address, form.city, form.postalCode, form.country].map((part) => part.trim()).filter(Boolean).join(', ')

  return (
    <div className="flex flex-col gap-4">
      <SummaryCard index="1" title="Personal Information" locked={locked} onEdit={() => onEdit(0)}>
        <Item label="Legal name" value={displayValue(fullName(form))} />
        <Item label="Patient ID" value={form.patientId} />
        <Item label="Date of birth" value={displayValue(form.dateOfBirth)} />
        <Item label="Age" value={age ? `${age.label}${age.flag ? ` · ${age.flag}` : ''}` : 'Not provided'} />
        <Item label="Gender" value={displayValue(form.gender)} />
        <Item label="National ID / passport" value={displayValue(form.nationalId)} />
        <Item label="Marital status" value={displayValue(form.maritalStatus)} />
        <Item label="Nationality" value={displayValue(form.nationality)} />
        <Item label="Preferred language" value={displayValue(form.language)} />
        <Item label="Photograph" value={form.photoName || 'No portrait added'} />
        <Item label="Accommodations" wide value={accommodations.length ? accommodations.join(', ') : 'None selected'} />
      </SummaryCard>

      <SummaryCard index="2" title="Contact & Emergency" locked={locked} onEdit={() => onEdit(1)}>
        <Item label="Primary phone" value={displayValue(form.primaryPhone)} />
        <Item label="Alternative phone" value={displayValue(form.altPhone)} />
        <Item label="Email" value={displayValue(form.email)} />
        <Item label="Preferred contact" value={displayValue(form.preferredContact)} />
        <Item label="Residential address" wide value={displayValue(address)} />
        <Item label="Billing address" value={form.billingSame ? 'Same as residential address' : 'Different from residential address'} />
        <Item label="Emergency contact" value={displayValue(form.proxyName)} />
        <Item label="Relationship" value={displayValue(form.relationship)} />
        <Item label="Emergency phone" value={displayValue(form.emergencyPhone)} />
        <Item label="Secondary phone" value={displayValue(form.proxySecondaryPhone)} />
        <Item label="Emergency email" value={displayValue(form.proxyEmail)} />
        <Item label="Contact authorization" value={form.proxyAuthorized ? 'Confirmed for this preview' : 'Not confirmed'} />
      </SummaryCard>

      <SummaryCard index="3" title="Medical Information" locked={locked} onEdit={() => onEdit(2)}>
        <Item label="Blood group" value={displayValue(form.bloodGroup)} />
        <Item label="Height" value={form.heightCm.trim() ? `${form.heightCm.trim()} cm` : 'Not provided'} />
        <Item label="Weight" value={form.weightKg.trim() ? `${form.weightKg.trim()} kg` : 'Not provided'} />
        <Item label="Conditions" wide value={displayValue(form.conditions)} />
        <Item label="Surgeries" wide value={form.noSurgeries ? 'No prior surgeries recorded' : displayValue(form.surgeries)} />
        <Item
          label="Medications"
          wide
          value={medications.length
            ? medications.map((row) => [row.name, row.dosage, row.frequency].filter(Boolean).join(' · ')).join('; ')
            : 'None added'}
        />
        <Item
          label="Allergies"
          wide
          value={form.nkda
            ? 'No known allergies'
            : allergies.length
              ? allergies.map((row) => [row.substance, row.severity].filter(Boolean).join(' · ')).join('; ')
              : 'None added'}
        />
        <Item label="Other history" wide value={displayValue(form.history)} />
        <Item
          label="Critical alerts"
          wide
          value={form.alerts.length
            ? form.alerts.map((alert) => `${alert.title} (${alert.severity})`).join('; ')
            : 'No critical alerts'}
        />
      </SummaryCard>

      <section className="rounded-[12px] border border-[#BFDBFE] bg-[#EFF6FF] p-4 sm:p-5">
        <h2 className="text-section-heading font-semibold text-body-text">4. Confirmation</h2>
        <p className="mt-1 text-[13px] leading-5 text-muted">
          Submitting keeps this intake in the current front desk session. It does not create a permanent clinic record.
        </p>
        {locked ? (
          <p className="mt-3 text-[14px] font-medium text-body-text">Intake confirmation was accepted for this session preview.</p>
        ) : (
          <div className="mt-3">
            <Checkbox
              label="I confirm these intake details are ready to submit"
              description="I have reviewed the personal, contact, and medical sections above."
              required
              checked={form.confirmIntake}
              error={errors.confirmIntake}
              onChange={(checked) => onChange('confirmIntake', checked)}
            />
          </div>
        )}
      </section>
    </div>
  )
}
