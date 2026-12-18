import { useState } from 'react'
import { useParams } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import InputField from '../../components/common/InputField.jsx'
import { Modal } from '../../components/common/Overlays.jsx'
import { getInitials } from '../../features/clinical/clinicalFormatters.js'
import useClinical from '../../features/clinical/useClinical.js'
import useAuth from '../../hooks/useAuth.js'
import { formatPatientDate, patientAge } from '../../services/patientService.js'
import PatientAccessRestricted from './PatientAccessRestricted.jsx'

function ProfileRow({ label, value }) {
  return (
    <div className="grid grid-cols-[135px_minmax(0,1fr)] items-start gap-4 py-2 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium break-words text-body-text">{value || '—'}</dd>
    </div>
  )
}

export default function PatientProfilePage() {
  const { patientId: routePatientId } = useParams()
  const { user } = useAuth()
  const { patients, loading, updateMyPatientProfile } = useClinical()

  const [updateOpen, setUpdateOpen] = useState(false)
  const [form, setForm] = useState({
    phone: '',
    email: '',
    address: '',
    emergencyName: '',
    emergencyPhone: '',
  })
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)

  if (routePatientId && user?.id && routePatientId !== user.id) {
    return <PatientAccessRestricted />
  }

  const profile = patients[0] || null
  const age = profile?.dateOfBirth ? patientAge(profile.dateOfBirth) : null

  function openUpdateModal() {
    setForm({
      phone: profile?.phone || '',
      email: profile?.email || '',
      address: profile?.address || '',
      emergencyName: profile?.emergencyName || '',
      emergencyPhone: profile?.emergencyPhone || '',
    })
    setUpdateOpen(true)
  }

  async function handleSaveUpdate(event) {
    event.preventDefault()
    if (!user?.id) return
    setSaving(true)
    await updateMyPatientProfile(user.id, form)
    setSaving(false)
    setUpdateOpen(false)
    setFeedback('Your profile contact details have been updated.')
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">My Profile</h1>
          <p className="mt-1 text-body text-muted">Personal &amp; contact information</p>
        </div>
        <Button variant="secondary" onClick={openUpdateModal} disabled={loading || !profile}>
          Request Update
        </Button>
      </div>

      {feedback && (
        <Feedback type="success" message={feedback} onClose={() => setFeedback('')} />
      )}

      {loading ? (
        <div className="rounded-[12px] border border-divider bg-white p-6 text-body text-muted">
          Loading personal profile...
        </div>
      ) : !profile ? (
        <div className="rounded-[12px] border border-divider bg-white p-6 text-body text-muted">
          Profile information is unavailable.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-[12px] border border-divider bg-white p-5">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Personal Information
            </h2>
            <div className="mt-4 flex items-center gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-[13px] font-semibold text-primary">
                {getInitials(profile.name)}
              </span>
              <p className="text-[15px] font-semibold text-[#0F172A]">{profile.name}</p>
            </div>
            <dl className="mt-4 divide-y divide-divider/60">
              <ProfileRow label="Patient ID" value={profile.id} />
              <ProfileRow
                label="Date of birth"
                value={
                  profile.dateOfBirth
                    ? `${formatPatientDate(profile.dateOfBirth)}${age != null ? ` (${age})` : ''}`
                    : '—'
                }
              />
              <ProfileRow label="Gender" value={profile.gender} />
              <ProfileRow label="NIC" value={profile.nationalId} />
              <ProfileRow label="Marital status" value={profile.maritalStatus || 'Single'} />
            </dl>
          </section>

          <section className="rounded-[12px] border border-divider bg-white p-5">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Contact Information
            </h2>
            <dl className="mt-4 divide-y divide-divider/60">
              <ProfileRow label="Phone" value={profile.phone} />
              <ProfileRow label="Email" value={profile.email} />
              <ProfileRow label="Address" value={profile.address} />
              <ProfileRow
                label="Emergency contact"
                value={
                  profile.emergencyName
                    ? `${profile.emergencyName}${
                        profile.emergencyRelationship ? ` (${profile.emergencyRelationship})` : ''
                      }`
                    : '—'
                }
              />
              <ProfileRow label="Emergency phone" value={profile.emergencyPhone} />
            </dl>
          </section>
        </div>
      )}

      <Modal
        isOpen={updateOpen}
        onClose={() => setUpdateOpen(false)}
        title="Update Contact Information"
      >
        <form onSubmit={handleSaveUpdate} className="flex flex-col gap-3">
          <InputField
            label="Phone"
            value={form.phone}
            onChange={(v) => setForm((prev) => ({ ...prev, phone: v }))}
          />
          <InputField
            label="Email"
            type="email"
            value={form.email}
            onChange={(v) => setForm((prev) => ({ ...prev, email: v }))}
          />
          <InputField
            label="Address"
            value={form.address}
            onChange={(v) => setForm((prev) => ({ ...prev, address: v }))}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InputField
              label="Emergency contact"
              value={form.emergencyName}
              onChange={(v) => setForm((prev) => ({ ...prev, emergencyName: v }))}
            />
            <InputField
              label="Emergency phone"
              value={form.emergencyPhone}
              onChange={(v) => setForm((prev) => ({ ...prev, emergencyPhone: v }))}
            />
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setUpdateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
