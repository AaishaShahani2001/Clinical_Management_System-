import { Mail, MapPin, Phone, Shield, UserRound } from 'lucide-react'
import Checkbox from '../../../../components/common/Checkbox.jsx'
import InputField from '../../../../components/common/InputField.jsx'
import Select from '../../../../components/common/Select.jsx'
import {
  contactMethodOptions,
  countryOptions,
  relationshipOptions,
} from '../data/registrationOptions.js'
import { contactCompleteness, fullName, patientAge } from '../data/registrationForm.js'
import FormCard from './FormCard.jsx'

export default function Step2({ form, errors, onChange }) {
  const name = fullName(form)
  const age = patientAge(form.dateOfBirth)
  const complete = contactCompleteness(form)

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="flex min-w-0 flex-col gap-4">
        <FormCard
          icon={<Phone aria-hidden="true" />}
          title="Patient Contact Details"
          subtitle="Phone, email, and the preferred way to reach this patient."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="primary-phone"
              label="Primary Contact Phone"
              required
              placeholder="07XXXXXXXX"
              inputMode="numeric"
              maxLength={10}
              icon={<Phone aria-hidden="true" />}
              value={form.primaryPhone}
              error={errors.primaryPhone}
              helperText="Used for appointment and front desk contact."
              onChange={(value) => onChange('primaryPhone', value)}
            />
            <InputField
              id="alt-phone"
              label="Alternative Phone (Optional)"
              placeholder="07XXXXXXXX"
              inputMode="numeric"
              maxLength={10}
              value={form.altPhone}
              error={errors.altPhone}
              helperText="Secondary daytime number or extension."
              onChange={(value) => onChange('altPhone', value)}
            />
            <InputField
              id="email"
              label="Email Address"
              required
              type="email"
              placeholder="patient.name@example.com"
              icon={<Mail aria-hidden="true" />}
              value={form.email}
              error={errors.email}
              helperText="For visit notes and portal messages when a server is connected."
              onChange={(value) => onChange('email', value)}
            />
            <Select
              id="preferred-contact"
              label="Preferred Contact Method"
              options={contactMethodOptions}
              value={form.preferredContact}
              error={errors.preferredContact}
              onChange={(value) => onChange('preferredContact', value)}
            />
          </div>
        </FormCard>

        <FormCard
          icon={<MapPin aria-hidden="true" />}
          title="Residential Physical Address"
          subtitle="Home address used for this intake."
        >
          <div className="grid gap-4">
            <InputField
              id="address"
              label="Residential Street Address"
              required
              placeholder="e.g., 478 Evergreen Terrace, Apt 4B"
              value={form.address}
              error={errors.address}
              onChange={(value) => onChange('address', value)}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <InputField
                id="city"
                label="City / Municipality"
                required
                placeholder="e.g., Springfield"
                value={form.city}
                error={errors.city}
                onChange={(value) => onChange('city', value)}
              />
              <InputField
                id="postal-code"
                label="Postal Code / ZIP"
                required
                placeholder="e.g., 97477"
                value={form.postalCode}
                error={errors.postalCode}
                onChange={(value) => onChange('postalCode', value)}
              />
              <Select
                id="country"
                label="Country of Residence"
                required
                options={countryOptions}
                value={form.country}
                error={errors.country}
                onChange={(value) => onChange('country', value)}
              />
            </div>
            <Checkbox
              label="Billing address is identical to the residential address"
              description="Claims and receipts for this preview use this location."
              checked={form.billingSame}
              onChange={(checked) => onChange('billingSame', checked)}
            />
          </div>
        </FormCard>

        <FormCard
          icon={<Shield aria-hidden="true" />}
          title="Designated Healthcare Proxy & Emergency Contact"
          subtitle="Person to contact for updates and urgent care questions."
          action={<span className="rounded-full bg-danger-light px-2 py-1 text-[11px] font-semibold text-danger">Required</span>}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="proxy-name"
              label="Proxy Full Legal Name"
              required
              placeholder="e.g., Eleanor Vance"
              value={form.proxyName}
              error={errors.proxyName}
              onChange={(value) => onChange('proxyName', value)}
            />
            <Select
              id="relationship"
              label="Relationship to Patient"
              required
              placeholder="Select Relationship"
              options={relationshipOptions}
              value={form.relationship}
              error={errors.relationship}
              onChange={(value) => onChange('relationship', value)}
            />
            <InputField
              id="emergency-phone"
              label="Emergency Mobile Phone"
              required
              placeholder="07XXXXXXXX"
              inputMode="numeric"
              maxLength={10}
              value={form.emergencyPhone}
              error={errors.emergencyPhone}
              helperText="Reached first if the patient cannot be contacted."
              onChange={(value) => onChange('emergencyPhone', value)}
            />
            <InputField
              id="proxy-secondary-phone"
              label="Secondary / Work Contact Phone"
              placeholder="07XXXXXXXX"
              inputMode="numeric"
              maxLength={10}
              value={form.proxySecondaryPhone}
              error={errors.proxySecondaryPhone}
              onChange={(value) => onChange('proxySecondaryPhone', value)}
            />
            <InputField
              id="proxy-email"
              className="sm:col-span-2"
              label="Emergency Contact Email Address"
              type="email"
              placeholder="e.g., proxy.contact@example.com"
              value={form.proxyEmail}
              error={errors.proxyEmail}
              helperText="Optional. Used only as a contact note in this preview."
              onChange={(value) => onChange('proxyEmail', value)}
            />
          </div>
          <div className="mt-4 rounded-[10px] border border-[#BFDBFE] bg-[#EFF6FF] p-3">
            <Checkbox
              label="Emergency contact authorization"
              description="I confirm this person may be contacted about care if the patient cannot respond. This confirmation stays with the front desk preview."
              required
              checked={form.proxyAuthorized}
              error={errors.proxyAuthorized}
              onChange={(checked) => onChange('proxyAuthorized', checked)}
            />
          </div>
        </FormCard>
      </div>

      <aside className="flex flex-col gap-4">
        <section className="rounded-[12px] border border-divider bg-white p-4">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">Assigned system ID</p>
          <p className="mt-1 text-[18px] font-semibold text-body-text">{form.patientId}</p>
          <div className="mt-4 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-primary-light text-primary">
              <UserRound className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-body-text">{name || 'Patient name'}</p>
              <p className="truncate text-[12px] text-muted">
                {form.dateOfBirth || 'Date of birth'}{age ? ` · ${age.label}` : ''}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-body-text">Clinic proximity</h2>
            <span className="rounded-full bg-table-header px-2 py-0.5 text-[11px] font-semibold text-muted">Preview</span>
          </div>
          <div className="mt-3 grid h-28 place-items-center rounded-[10px] bg-[linear-gradient(160deg,#DBEAFE,#F8FAFC)] text-center text-[12px] leading-5 text-[#1E40AF]">
            Travel time is not calculated in this front desk preview.
          </div>
        </section>

        <section className="rounded-[12px] border border-divider bg-white p-4">
          <h2 className="text-[14px] font-semibold text-body-text">Contact completeness</h2>
          <p className="mt-1 text-[12px] leading-5 text-muted">Required contact and emergency fields for this step.</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-table-header">
            <div className="h-full rounded-full bg-primary" style={{ width: `${complete}%` }} />
          </div>
          <p className="mt-2 text-[12px] font-semibold text-primary">{complete}% complete</p>
        </section>

        <section className="rounded-[12px] border border-[#BFDBFE] bg-[#EFF6FF] p-4">
          <h2 className="text-[14px] font-semibold text-[#1E40AF]">Registration desk help</h2>
          <p className="mt-1 text-[12px] leading-5 text-[#1E40AF]">
            Phone numbers are 10 digits starting with 07. You can return to personal details without losing what you entered.
          </p>
        </section>
      </aside>
    </div>
  )
}
