import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, Lock, Mail, Pencil, Phone, Shield, UserRound } from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import useAuth from '../../../hooks/useAuth.js'
import {
  formatPatientDate,
  patientAge,
  patientInitials,
  withProfile,
} from './data/mockPatients.js'
import { fetchPatientProfile } from '../../../services/patientService.js'

const tabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'visits', label: 'Appointment History' },
  { id: 'consults', label: 'Consultation Records' },
  { id: 'prescriptions', label: 'Prescriptions' },
]

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-divider py-2.5 last:border-b-0">
      <dt className="text-label text-muted">{label}</dt>
      <dd className="text-right text-body font-medium break-words text-body-text">{value || '—'}</dd>
    </div>
  )
}

function Panel({ icon: Icon, title, aside, children }) {
  return (
    <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-[8px] bg-primary-light text-primary">
            <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </span>
          <h2 className="text-section-heading font-semibold text-body-text">{title}</h2>
        </div>
        {aside}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function bloodParts(group = '') {
  if (group.endsWith('+')) return { mark: group, name: 'Positive' }
  if (group.endsWith('-')) return { mark: group, name: 'Negative' }
  return { mark: group || '—', name: '' }
}

function exportSummary(patient) {
  const lines = [
    ['Patient ID', patient.id],
    ['Name', patient.name],
    ['Status', patient.status],
    ['Gender', patient.gender],
    ['Date of birth', patient.dateOfBirth],
    ['Phone', patient.phone],
    ['Email', patient.email],
    ['Address', patient.address],
    ['Emergency contact', patient.emergencyName],
    ['Emergency phone', patient.emergencyPhone],
    ['Relationship', patient.emergencyRelationship],
    ['Blood group', patient.bloodGroup],
  ]
  const csv = lines.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${patient.id}-summary.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function RestrictedNote({ name }) {
  return (
    <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-[8px] bg-table-header text-muted">
          <Lock aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </span>
        <h2 className="text-section-heading font-semibold text-body-text">Restricted clinical access</h2>
      </div>
      <p className="mt-3 text-body leading-6 text-muted">
        Consultation notes and prescriptions for {name} are not opened from this directory profile.
      </p>
    </section>
  )
}

function VisitTable({ visits }) {
  if (visits.length === 0) {
    return <p className="text-body text-muted">No appointment entries are stored on this profile.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-divider text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
            <th className="px-2 py-2">ID</th>
            <th className="px-2 py-2">Attending clinician</th>
            <th className="px-2 py-2">Specialty</th>
            <th className="px-2 py-2">Date</th>
            <th className="px-2 py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {visits.map((visit) => (
            <tr key={visit.id} className="border-b border-divider last:border-b-0">
              <td className="px-2 py-3 text-label font-semibold text-body-text">{visit.id}</td>
              <td className="px-2 py-3 text-body text-body-text">{visit.clinician}</td>
              <td className="px-2 py-3 text-body text-muted">{visit.specialty}</td>
              <td className="px-2 py-3 text-body text-muted">{formatPatientDate(visit.at)}</td>
              <td className="px-2 py-3"><StatusBadge status={visit.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PatientProfile() {
  const { patientId } = useParams()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const patientListPath = pathname.startsWith('/receptionist') ? '/receptionist/patients' : '/admin/patients'
  const { user } = useAuth()
  const [tab, setTab] = useState('overview')
  const [source, setSource] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const canManage = pathname.startsWith('/receptionist')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchPatientProfile(patientId)
      .then((patient) => {
        if (cancelled) return
        setSource(patient)
        setError(patient ? '' : 'This patient ID is not in the directory.')
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setSource(null)
        setError(err?.response?.data?.message || 'Unable to load this patient record.')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [patientId])

  if (loading) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-body text-muted">Loading patient record...</p>
      </section>
    )
  }

  if (!source) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <h1 className="text-main-heading font-semibold text-body-text">Patient not found</h1>
        <p className="mt-2 text-body text-muted">{error || 'This patient ID is not in the directory.'}</p>
        <Link to={patientListPath} className="mt-4 inline-flex text-body font-semibold text-primary">
          Back to Patients
        </Link>
      </section>
    )
  }

  const patient = withProfile(source)
  const age = patientAge(patient.dateOfBirth)
  const blood = bloodParts(patient.bloodGroup)
  const visits = patient.visits || []

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
            Patient Management
            <span className="px-1.5">/</span>
            <span className="text-primary">Patient Profile</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-main-heading font-semibold text-body-text">Patient Profile — {patient.name}</h1>
            <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold tracking-[0.06em] text-success uppercase">
              Verified record
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<ArrowLeft />} onClick={() => navigate(patientListPath)}>
            Back to Patients
          </Button>
          <Button variant="secondary" icon={<Download />} onClick={() => exportSummary(patient)}>
            Export Summary
          </Button>
          <Button
            icon={<Pencil />}
            onClick={canManage ? () => navigate(`${patientListPath}/${patient.id}/edit`) : undefined}
          >
            Edit Profile
          </Button>
        </div>
      </div>

      <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="relative inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-primary-light text-[18px] font-semibold text-primary">
              {patientInitials(patient.name)}
              <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-white bg-success" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-page-title font-semibold text-body-text">{patient.name}</h2>
                <span className="text-label text-muted">{patient.pronouns}</span>
                <StatusBadge status={patient.status} />
                <span className="rounded-full border border-divider bg-white px-2 py-0.5 text-[11px] font-medium text-body-text">
                  {patient.coverage}
                </span>
              </div>
              <p className="mt-1 text-label text-muted">
                ID: {patient.id}
                <span className="px-1.5">·</span>
                {age == null ? 'Age unavailable' : `${age} yrs`}
                <span className="px-1.5">·</span>
                {patient.gender} (DOB: {formatPatientDate(patient.dateOfBirth)})
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-label text-body-text">
                <Phone aria-hidden="true" className="size-3.5 text-primary" />
                {patient.phone}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[12px] border border-divider bg-app-background px-4 py-3">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Registration date</p>
              <p className="mt-1 text-body font-medium text-body-text">{formatPatientDate(patient.registeredAt)}</p>
              <p className="text-label text-muted">Directory intake</p>
            </div>
            <div className="rounded-[12px] border border-divider bg-app-background px-4 py-3">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Last visit</p>
              <p className="mt-1 text-body font-medium text-body-text">
                {patient.lastVisitAt ? formatPatientDate(patient.lastVisitAt) : '—'}
              </p>
              <p className="text-label text-muted">{patient.lastVisitType || 'No visit recorded'}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 border-b border-divider pb-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map((item) => {
            const counts = {
              visits: visits.length,
              consults: patient.consultCount,
              prescriptions: patient.prescriptionCount,
            }
            const count = counts[item.id]
            const selected = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-body font-medium ${
                  selected ? 'bg-primary text-white' : 'text-muted hover:bg-table-header hover:text-body-text'
                }`}
              >
                {item.label}
                {count != null && (
                  <span className={`rounded-full px-1.5 text-[11px] ${selected ? 'bg-white/20 text-white' : 'bg-table-header text-muted'}`}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <p className="shrink-0 text-label text-muted">
          Role: <span className="font-medium text-body-text">{user?.role || 'Clinic Administrator'}</span>
        </p>
      </div>

      {tab === 'visits' && (
        <Panel icon={UserRound} title="Appointment history">
          <VisitTable visits={visits} />
        </Panel>
      )}

      {(tab === 'consults' || tab === 'prescriptions') && <RestrictedNote name={patient.name} />}

      {tab === 'overview' && (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel icon={UserRound} title="Personal information">
              <dl>
                <DetailRow label="Full legal name" value={patient.name} />
                <DetailRow label="Date of birth" value={formatPatientDate(patient.dateOfBirth)} />
                <DetailRow label="Age" value={age == null ? '—' : `${age} years`} />
                <DetailRow label="Gender" value={patient.gender} />
                <DetailRow label="National ID" value={patient.nationalId} />
              </dl>
            </Panel>

            <Panel icon={Mail} title="Contact details">
              <dl>
                <DetailRow label="Primary phone" value={patient.phone} />
                <DetailRow label="Alternative phone" value={patient.alternatePhone} />
                <DetailRow label="Email address" value={patient.email} />
                <DetailRow label="Residential address" value={patient.address} />
                <DetailRow label="City & postal code" value={[patient.city, patient.postalCode].filter(Boolean).join(' · ')} />
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-medium text-success">
                  Preferred channel: {patient.contactPreference}
                </span>
                <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-medium text-success">
                  Consent {patient.consent}
                </span>
              </div>
            </Panel>

            <div className="flex flex-col gap-4">
              <Panel
                icon={Phone}
                title="Emergency contact"
                aside={<span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary">Primary</span>}
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary">
                    {patientInitials(patient.emergencyName)}
                  </span>
                  <div>
                    <p className="text-body font-semibold text-body-text">{patient.emergencyName}</p>
                    <p className="text-label text-muted">{patient.emergencyRelationship}</p>
                  </div>
                </div>
                <p className="mt-3 inline-flex items-center gap-1.5 text-body font-medium text-body-text">
                  <Phone aria-hidden="true" className="size-3.5 text-primary" />
                  {patient.emergencyPhone}
                </p>
                <p className="mt-2 text-label text-success">Listed as the primary emergency contact.</p>
              </Panel>

              <Panel icon={Shield} title="Intake metadata">
                <dl>
                  <DetailRow label="Patient ID" value={patient.id} />
                  <DetailRow label="Registration date" value={formatPatientDate(patient.registeredAt)} />
                  <DetailRow label="Registration time" value={patient.registeredTime} />
                  <DetailRow label="Registered by" value={patient.registeredBy} />
                </dl>
              </Panel>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
            <section className="rounded-[12px] border border-primary/30 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-section-heading font-semibold text-body-text">Medical summary & clinical alerts</h2>
                  <p className="mt-1 text-label text-muted">Blood group, allergies, and notes stored with this profile.</p>
                </div>
                <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-medium text-danger">
                  {patient.allergies.length + (patient.warning ? 1 : 0)} alerts
                </span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
                <article className="rounded-[12px] border border-divider p-4">
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Blood group</p>
                  <p className="mt-2 text-[28px] leading-none font-semibold text-danger">{blood.mark}</p>
                  {blood.name && <p className="mt-2 text-label text-muted">{blood.name}</p>}
                </article>
                <article className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] p-4">
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-danger uppercase">Known allergies</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {patient.allergies.length === 0 ? (
                      <p className="text-body text-body-text">None recorded</p>
                    ) : patient.allergies.map((allergy) => (
                      <span key={allergy.name} className="rounded-full bg-white px-2.5 py-1 text-[12px] font-medium text-danger">
                        {allergy.name}
                        <span className="ml-1 text-muted">{allergy.level}</span>
                      </span>
                    ))}
                  </div>
                </article>
                <article className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] p-4">
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-danger uppercase">Clinical note</p>
                  <p className="mt-2 text-label leading-5 text-danger">
                    {patient.warning || 'No clinical warning is recorded on this profile.'}
                  </p>
                </article>
              </div>
              <div className="mt-3 rounded-[12px] border border-divider p-4">
                <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Relevant medical conditions</p>
                {patient.conditions.length === 0 ? (
                  <p className="mt-2 text-body text-muted">None recorded</p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-1">
                    {patient.conditions.map((condition) => (
                      <li key={condition} className="text-body text-body-text">{condition}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
            <RestrictedNote name={patient.name} />
          </div>

          <Panel
            icon={UserRound}
            title="Recent appointment records"
            aside={(
              <button type="button" onClick={() => setTab('visits')} className="text-label font-semibold text-primary">
                View all ({visits.length})
              </button>
            )}
          >
            <VisitTable visits={visits} />
          </Panel>
        </>
      )}
    </div>
  )
}

export default PatientProfile
