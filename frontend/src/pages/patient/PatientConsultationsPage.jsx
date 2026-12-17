import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import { doctorShortName, formatDisplayDate } from '../../features/clinical/clinicalFormatters.js'
import useClinical from '../../features/clinical/useClinical.js'
import useAuth from '../../hooks/useAuth.js'
import PatientAccessRestricted from './PatientAccessRestricted.jsx'

function DiagnosisRow({ label, value }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-3 py-2 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-body-text">{value || '—'}</dd>
    </div>
  )
}

export default function PatientConsultationsPage() {
  const { patientId: routePatientId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { consultations } = useClinical()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState('')

  const myConsultations = useMemo(() => {
    const own = consultations.filter((c) => c.patientId === user?.id)
    const term = query.trim().toLowerCase()
    if (!term) return own
    return own.filter((c) =>
      [c.chiefComplaint, c.diagnosis, c.doctorName, c.date].some((v) =>
        String(v).toLowerCase().includes(term),
      ),
    )
  }, [consultations, user?.id, query])

  if (routePatientId && user?.id && routePatientId !== user.id) {
    return <PatientAccessRestricted />
  }

  const selected =
    myConsultations.find((c) => c.id === selectedId) ?? myConsultations[0] ?? null

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">My Consultations</h1>
          <p className="mt-1 text-body text-muted">Past consultations and diagnoses</p>
        </div>
        <div className="w-full sm:w-72">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search diagnoses, doctors..."
            label="Search my consultations"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-[12px] border border-divider bg-white p-5 xl:col-span-2">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">
            Consultation History
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-table-header text-[12px] font-medium text-muted">
                  <th className="rounded-l-[6px] px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Reason</th>
                  <th className="px-3 py-2.5">Doctor</th>
                  <th className="rounded-r-[6px] px-3 py-2.5">Diagnosis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {myConsultations.map((c) => {
                  const isActive = selected?.id === c.id
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-primary-light/35' : 'hover:bg-app-background'
                      }`}
                    >
                      <td className="px-3 py-3 whitespace-nowrap text-body-text">
                        {formatDisplayDate(c.date)}
                      </td>
                      <td className="px-3 py-3 text-body-text">{c.chiefComplaint}</td>
                      <td className="px-3 py-3 text-muted">{doctorShortName(c.doctorName)}</td>
                      <td className="px-3 py-3 font-medium text-body-text">
                        {c.diagnosis || 'Pending'}
                      </td>
                    </tr>
                  )
                })}
                {myConsultations.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-8 text-center text-muted">
                      No consultation records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-[12px] border border-divider bg-white p-5">
          {selected ? (
            <>
              <h2 className="text-section-heading font-semibold text-[#0F172A]">
                Diagnosis Detail · {formatDisplayDate(selected.date)}
              </h2>
              <dl className="mt-4 divide-y divide-divider/60">
                <DiagnosisRow label="Diagnosis" value={selected.diagnosis || 'Pending'} />
                <DiagnosisRow label="Doctor" value={selected.doctorName} />
                <DiagnosisRow label="Vitals" value={selected.vitals} />
                <DiagnosisRow label="Treatment" value={selected.treatmentPlan} />
                <DiagnosisRow
                  label="Follow-up"
                  value={selected.followUpDate ? formatDisplayDate(selected.followUpDate) : 'None required'}
                />
                <DiagnosisRow label="Prescription" value={selected.prescriptionId || 'None'} />
              </dl>

              {selected.prescriptionId && (
                <div className="mt-5">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      navigate(`/patient/prescriptions?rxId=${selected.prescriptionId}`)
                    }
                  >
                    View Prescription {selected.prescriptionId}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <p className="text-body text-muted">Select a consultation to view its diagnosis.</p>
          )}
        </section>
      </div>
    </div>
  )
}
