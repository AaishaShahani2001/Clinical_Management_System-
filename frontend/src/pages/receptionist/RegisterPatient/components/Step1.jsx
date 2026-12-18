import { useRef } from 'react'
import { Camera, Shield, Upload, UserRound } from 'lucide-react'
import Checkbox from '../../../../components/common/Checkbox.jsx'
import DatePicker from '../../../../components/common/DatePicker.jsx'
import InputField from '../../../../components/common/InputField.jsx'
import Select from '../../../../components/common/Select.jsx'
import { todayISO } from '../../../../utils/format.js'
import {
  accommodationOptions,
  genderOptions,
  languageOptions,
  maritalStatusOptions,
  nationalityOptions,
} from '../data/registrationOptions.js'
import { patientAge } from '../data/registrationForm.js'
import FormCard from './FormCard.jsx'

export default function Step1({ form, errors, onChange, onPhoto, photoUrl, captureNote }) {
  const fileRef = useRef(null)
  const age = patientAge(form.dateOfBirth)

  function takeFile(file) {
    if (file) onPhoto(file)
  }

  return (
    <div className="flex flex-col gap-4">
      <FormCard
        icon={<UserRound aria-hidden="true" />}
        title="Personal Demographics"
        subtitle="Legal identification used for this front desk intake."
        action={<span className="shrink-0 text-[12px] font-medium text-danger">* Required intake fields</span>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            id="legal-first-name"
            label="Legal First Name"
            required
            placeholder="e.g., Jonathan"
            value={form.firstName}
            error={errors.firstName}
            onChange={(value) => onChange('firstName', value)}
          />
          <InputField
            id="legal-last-name"
            label="Legal Last Name"
            required
            placeholder="e.g., Vance"
            value={form.lastName}
            error={errors.lastName}
            onChange={(value) => onChange('lastName', value)}
          />
          <DatePicker
            id="date-of-birth"
            label="Date of Birth"
            required
            min="1900-01-01"
            max={todayISO()}
            value={form.dateOfBirth}
            error={errors.dateOfBirth}
            onChange={(value) => onChange('dateOfBirth', value)}
          />
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="text-[13px] leading-5 font-medium text-body-text">Calculated Age / Pediatric/Geriatric Flag</p>
            <div className="flex h-[42px] items-center rounded-[6px] border border-input-border bg-table-header px-3 text-[14px] text-body-text">
              {age ? (
                <span>{age.label}{age.flag ? ` · ${age.flag}` : ''}</span>
              ) : (
                <span className="text-muted">Auto-calculated upon DOB selection</span>
              )}
            </div>
          </div>
          <Select
            id="gender"
            label="Biological Sex / Administrative Gender"
            required
            placeholder="Select Gender"
            options={genderOptions}
            value={form.gender}
            error={errors.gender}
            onChange={(value) => onChange('gender', value)}
          />
          <InputField
            id="national-id"
            label="National ID / Passport Number"
            placeholder="e.g., 941284920V or Passport Number"
            icon={<Shield aria-hidden="true" />}
            value={form.nationalId}
            onChange={(value) => onChange('nationalId', value)}
          />
          <Select
            id="marital-status"
            label="Marital Status"
            placeholder="Select Status"
            options={maritalStatusOptions}
            value={form.maritalStatus}
            onChange={(value) => onChange('maritalStatus', value)}
          />
          <Select
            id="nationality"
            label="Nationality / Citizenship"
            placeholder="Select Nationality"
            options={nationalityOptions}
            value={form.nationality}
            onChange={(value) => onChange('nationality', value)}
          />
        </div>
      </FormCard>

      <FormCard
        icon={<Camera aria-hidden="true" />}
        title="Biometrics, Photo & Care Preferences"
        subtitle="Optional portrait, spoken language, and communication needs."
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="text-[13px] font-medium text-body-text">Patient Identification Photograph <span className="text-muted">(Optional)</span></p>
            <div
              className="mt-2 flex flex-col items-center rounded-[12px] border border-dashed border-input-border bg-app-background px-4 py-6 text-center"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                takeFile(event.dataTransfer.files?.[0])
              }}
            >
              {photoUrl ? (
                <img src={photoUrl} alt="" className="size-16 rounded-full object-cover" />
              ) : (
                <span className="grid size-16 place-items-center rounded-full bg-primary-light text-primary">
                  <UserRound className="size-7" aria-hidden="true" />
                </span>
              )}
              <p className="mt-3 text-[14px] font-medium text-body-text">
                {form.photoName || 'Drop patient portrait here'}
              </p>
              <p className="mt-1 text-[12px] text-muted">JPG, PNG, or WebP up to 5 MB.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-input-border bg-white px-3 text-[13px] font-medium text-body-text hover:bg-table-header"
                >
                  <Upload className="size-4" aria-hidden="true" />
                  Browse File
                </button>
                <button
                  type="button"
                  onClick={() => onPhoto(null)}
                  className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-primary bg-primary-light px-3 text-[13px] font-medium text-primary"
                >
                  <Camera className="size-4" aria-hidden="true" />
                  WebCam Capture
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Patient portrait"
                onChange={(event) => {
                  takeFile(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
            </div>
            {errors.photoName && <p className="mt-2 text-[13px] text-danger">{errors.photoName}</p>}
            {captureNote && <p className="mt-2 text-[13px] text-muted">{captureNote}</p>}
          </div>

          <div className="flex flex-col gap-4">
            <Select
              id="spoken-language"
              label="Preferred Primary Spoken Language"
              options={languageOptions}
              value={form.language}
              helperText="Interpreter support can be noted below when English is not the preferred language."
              onChange={(value) => onChange('language', value)}
            />
            <div>
              <p className="text-[13px] font-medium text-body-text">Accessibility & Communication Accommodations</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {accommodationOptions.map((item) => (
                  <Checkbox
                    key={item.key}
                    label={item.label}
                    checked={form.accommodations[item.key]}
                    onChange={(checked) => onChange('accommodations', { ...form.accommodations, [item.key]: checked })}
                  />
                ))}
              </div>
            </div>
            <p className="rounded-[8px] bg-primary-light px-3 py-2 text-[12px] leading-5 text-[#1E40AF]">
              This portrait and identity note stay with the front desk preview. They are not checked against an external patient index.
            </p>
          </div>
        </div>
      </FormCard>
    </div>
  )
}
