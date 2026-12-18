import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { formatDisplayDate, getStatusBadgeProps } from '../../features/clinical/clinicalFormatters.js'
import useClinical from '../../features/clinical/useClinical.js'
import useAuth from '../../hooks/useAuth.js'
import PatientAccessRestricted from './PatientAccessRestricted.jsx'

export default function PatientPrescriptionsPage() {
  const { patientId: routePatientId } = useParams()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const { prescriptions } = useClinical()
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedId, setSelectedId] = useState(() => searchParams.get('rxId') || '')

  // Patient-specific access restriction: only show issued/completed/expired prescriptions for this patient.
  const myPrescriptions = useMemo(() => {
    return prescriptions
      .filter((rx) => rx.patientId === user?.id && rx.status !== 'Draft')
      .filter((rx) => !statusFilter || rx.status === statusFilter)
  }, [prescriptions, user?.id, statusFilter])

  if (routePatientId && user?.id && routePatientId !== user.id) {
    return <PatientAccessRestricted />
  }

  const selected =
    myPrescriptions.find((rx) => rx.id === selectedId) ?? myPrescriptions[0] ?? null

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">My Prescriptions</h1>
          <p className="mt-1 text-body text-muted">Prescriptions and medication details</p>
        </div>
        <Select
          aria-label="Filter prescriptions by status"
          value={statusFilter}
          onChange={setStatusFilter}
          placeholder="Status: All"
          options={['Active', 'Completed', 'Expired']}
          className="w-44"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-[12px] border border-divider bg-white p-5">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">Prescriptions</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-table-header text-[12px] font-medium text-muted">
                  <th className="rounded-l-[6px] px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="rounded-r-[6px] px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {myPrescriptions.map((rx) => {
                  const badge = getStatusBadgeProps(rx.status)
                  const isActive = selected?.id === rx.id
                  return (
                    <tr
                      key={rx.id}
                      onClick={() => setSelectedId(rx.id)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-primary-light/35' : 'hover:bg-app-background'
                      }`}
                    >
                      <td className="px-3 py-3 font-semibold text-body-text">{rx.id}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-muted">
                        {formatDisplayDate(rx.date)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          showDot={false}
                          status={badge.status}
                          variant={badge.variant}
                          label={badge.label}
                        />
                      </td>
                    </tr>
                  )
                })}
                {myPrescriptions.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-8 text-center text-muted">
                      No prescriptions available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-[12px] border border-divider bg-white p-5 xl:col-span-2">
          {selected ? (
            <>
              <h2 className="text-section-heading font-semibold text-[#0F172A]">
                {selected.id} · Issued {formatDisplayDate(selected.date)}
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="bg-table-header text-[12px] font-medium text-muted">
                      <th className="rounded-l-[6px] px-3 py-2.5">Medicine</th>
                      <th className="px-3 py-2.5">Dosage</th>
                      <th className="px-3 py-2.5">Frequency</th>
                      <th className="px-3 py-2.5">Duration</th>
                      <th className="rounded-r-[6px] px-3 py-2.5">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {selected.medicines.map((med) => (
                      <tr key={med.id}>
                        <td className="px-3 py-3 font-medium text-body-text">{med.name}</td>
                        <td className="px-3 py-3 text-body-text">{med.dosage}</td>
                        <td className="px-3 py-3 text-body-text">{med.frequency}</td>
                        <td className="px-3 py-3 text-body-text">{med.duration}</td>
                        <td className="px-3 py-3 text-muted">{med.instructions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 border-t border-divider pt-3 text-[13px] text-muted">
                Notes: {selected.notes || 'Follow doctor instructions.'} Prescribed by{' '}
                {selected.doctorName}.
              </p>
            </>
          ) : (
            <p className="text-body text-muted">
              Select a prescription from the list to view medication details.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
