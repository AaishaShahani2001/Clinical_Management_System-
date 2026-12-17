import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import { formatDisplayDate } from '../../features/clinical/clinicalFormatters.js'
import useClinical from '../../features/clinical/useClinical.js'
import useAuth from '../../hooks/useAuth.js'
import PatientAccessRestricted from './PatientAccessRestricted.jsx'

function RecordRow({ label, value }) {
  return (
    <div className="grid grid-cols-[135px_minmax(0,1fr)] items-start gap-3 py-2 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-body-text">{value || '—'}</dd>
    </div>
  )
}

export default function PatientMedicalRecordPage() {
  const { patientId: routePatientId } = useParams()
  const { user } = useAuth()
  const { patients, fetchRecordForPatient } = useClinical()
  const [tab, setTab] = useState('record')
  const [record, setRecord] = useState(null)

  const forbidden = Boolean(routePatientId && user?.id && routePatientId !== user.id)

  useEffect(() => {
    let cancelled = false
    if (!user?.id || forbidden) return
    fetchRecordForPatient(user.id).then((data) => {
      if (!cancelled) setRecord(data)
    })
    return () => {
      cancelled = true
    }
  }, [user?.id, forbidden, fetchRecordForPatient])

  if (forbidden) {
    return <PatientAccessRestricted />
  }

  const profile = patients[0] || {}
  const allergiesText =
    (record?.allergies || profile.allergies || [])
      .map((a) => (typeof a === 'string' ? a : `${a.name}${a.level ? ` (${a.level.toLowerCase()})` : ''}`))
      .join(', ') || 'None recorded'

  const conditionsText =
    (record?.conditions || profile.conditions || []).join(', ') || 'None recorded'

  function downloadRecordSummary() {
    const lines = [
      `Patient Medical Record Summary - ${profile.name || user?.name} (${user?.id})`,
      `Blood group: ${profile.bloodGroup || '—'}`,
      `Height / Weight: ${record?.vitals?.height || '—'} / ${record?.vitals?.weight || '—'}`,
      `Blood pressure: ${record?.vitals?.bloodPressure || '—'}`,
      `Allergies: ${allergiesText}`,
      `Chronic conditions: ${conditionsText}`,
      `Last updated: ${formatDisplayDate(record?.lastUpdated)}`,
      '',
      'Medical History:',
      ...(record?.history || []).map((h) => `- ${h.year}: ${h.entry}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${user?.id || 'patient'}-medical-record.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">My Medical Record</h1>
          <p className="mt-1 text-body text-muted">Medical record and medical history</p>
        </div>
        <Button variant="secondary" icon={<Download />} onClick={downloadRecordSummary}>
          Download
        </Button>
      </div>

      <div className="flex gap-6 border-b border-divider">
        <button
          type="button"
          onClick={() => setTab('record')}
          className={`border-b-2 pb-2.5 text-[14px] font-medium transition-colors ${
            tab === 'record'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted hover:text-body-text'
          }`}
        >
          Medical Record
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`border-b-2 pb-2.5 text-[14px] font-medium transition-colors ${
            tab === 'history'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted hover:text-body-text'
          }`}
        >
          Medical History
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {tab === 'record' && (
          <section className="rounded-[12px] border border-divider bg-white p-5">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">Medical Record</h2>
            <dl className="mt-4 divide-y divide-divider/60">
              <RecordRow label="Blood group" value={profile.bloodGroup} />
              <RecordRow
                label="Height / Weight"
                value={
                  record?.vitals
                    ? `${record.vitals.height || '—'} / ${record.vitals.weight || '—'}`
                    : '—'
                }
              />
              <RecordRow label="Latest BP / HR" value={record?.vitals ? `${record.vitals.bloodPressure} · ${record.vitals.heartRate}` : '—'} />
              <RecordRow label="Allergies" value={allergiesText} />
              <RecordRow label="Chronic conditions" value={conditionsText} />
              <RecordRow label="Last updated" value={formatDisplayDate(record?.lastUpdated)} />
            </dl>
          </section>
        )}

        <section
          className={`rounded-[12px] border border-divider bg-white p-5 ${
            tab === 'history' ? 'lg:col-span-2' : ''
          }`}
        >
          <h2 className="text-section-heading font-semibold text-[#0F172A]">Medical History</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {(record?.history || []).map((item, idx) => (
              <li
                key={`${item.year}-${idx}`}
                className="border-l-2 border-primary/50 pl-3 text-[13px]"
              >
                <span className="font-semibold text-[#0F172A]">{item.year}</span>
                <span className="px-1.5 text-muted">·</span>
                <span className="text-body-text">{item.entry}</span>
              </li>
            ))}
            {(record?.history || []).length === 0 && (
              <li className="text-[13px] text-muted">No medical history entries recorded yet.</li>
            )}
          </ul>
        </section>
      </div>

      {tab === 'record' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-[12px] border border-divider bg-white p-5">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Current Medications
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-table-header text-[12px] font-medium text-muted">
                    <th className="rounded-l-[6px] px-3 py-2.5">Medicine</th>
                    <th className="px-3 py-2.5">Dosage</th>
                    <th className="rounded-r-[6px] px-3 py-2.5">Since</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {(record?.currentMedications || []).map((med) => (
                    <tr key={`${med.medicine}-${med.since}`}>
                      <td className="px-3 py-3 font-medium text-body-text">{med.medicine}</td>
                      <td className="px-3 py-3 text-body-text">{med.dosage}</td>
                      <td className="px-3 py-3 text-muted">{med.since}</td>
                    </tr>
                  ))}
                  {(record?.currentMedications || []).length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-6 text-center text-muted">
                        No active medications.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-[12px] border border-divider bg-white p-5">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">Lab Results</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-table-header text-[12px] font-medium text-muted">
                    <th className="rounded-l-[6px] px-3 py-2.5">Test</th>
                    <th className="px-3 py-2.5">Result</th>
                    <th className="rounded-r-[6px] px-3 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {(record?.labResults || []).map((lab) => (
                    <tr key={`${lab.test}-${lab.date}`}>
                      <td className="px-3 py-3 font-medium text-body-text">{lab.test}</td>
                      <td className="px-3 py-3 text-body-text">{lab.result}</td>
                      <td className="px-3 py-3 text-muted">
                        {formatDisplayDate(lab.date, false)}
                      </td>
                    </tr>
                  ))}
                  {(record?.labResults || []).length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-6 text-center text-muted">
                        No lab results available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
