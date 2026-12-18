import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import { formatDisplayDate } from '../../features/clinical/clinicalFormatters.js'
import useClinical from '../../features/clinical/useClinical.js'

function DetailLine({ label, value }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-3 py-2 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-body-text">{value || '—'}</dd>
    </div>
  )
}

export default function DoctorConsultationHistoryPage() {
  const navigate = useNavigate()
  const { consultations } = useClinical()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState('')

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return consultations
    return consultations.filter((item) =>
      [item.id, item.patientName, item.diagnosis, item.chiefComplaint].some((v) =>
        String(v).toLowerCase().includes(term),
      ),
    )
  }, [consultations, query])

  const selected =
    consultations.find((item) => item.id === selectedId) ?? filtered[0] ?? consultations[0] ?? null

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">Consultation History</h1>
          <p className="mt-1 text-body text-muted">Past consultations</p>
        </div>
        <div className="w-full sm:w-72">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Filter by ID, patient, diagnosis..."
            label="Filter consultation history"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-[12px] border border-divider bg-white p-5 xl:col-span-2">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">All Consultations</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <thead>
                <tr className="bg-table-header text-[12px] font-medium text-muted">
                  <th className="rounded-l-[6px] px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Patient</th>
                  <th className="rounded-r-[6px] px-3 py-2.5">Diagnosis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider text-[13px]">
                {filtered.map((item) => {
                  const isActive = selected?.id === item.id
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-primary-light/35' : 'hover:bg-app-background'
                      }`}
                    >
                      <td className="px-3 py-3 font-semibold text-body-text">{item.id}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-muted">
                        {formatDisplayDate(item.date)}
                      </td>
                      <td className="px-3 py-3 font-medium text-body-text">{item.patientName}</td>
                      <td className="px-3 py-3 text-body-text">
                        {item.diagnosis || item.chiefComplaint}
                      </td>
                    </tr>
                  )
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-8 text-center text-muted">
                      No consultations match your search.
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
                Consultation {selected.id}
              </h2>
              <dl className="mt-4 divide-y divide-divider/60">
                <DetailLine label="Date" value={formatDisplayDate(selected.date)} />
                <DetailLine label="Complaint" value={selected.chiefComplaint} />
                <DetailLine label="Diagnosis" value={selected.diagnosis || 'Pending'} />
                <DetailLine label="Treatment" value={selected.treatmentPlan} />
                <DetailLine
                  label="Follow-up"
                  value={selected.followUpDate ? formatDisplayDate(selected.followUpDate) : 'None required'}
                />
                <DetailLine label="Prescription" value={selected.prescriptionId || 'None'} />
              </dl>

              <div className="mt-5 flex flex-wrap gap-2">
                {selected.prescriptionId && (
                  <Button
                    variant="secondary"
                    onClick={() => navigate(`/doctor/prescriptions/${selected.prescriptionId}`)}
                  >
                    View Prescription
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={() => navigate(`/doctor/medical-records/${selected.patientId}`)}
                >
                  Medical Record
                </Button>
              </div>
            </>
          ) : (
            <p className="text-body text-muted">Select a consultation to view its details.</p>
          )}
        </section>
      </div>
    </div>
  )
}
