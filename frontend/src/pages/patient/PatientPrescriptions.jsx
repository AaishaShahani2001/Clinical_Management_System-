import useData from '../../context/useData.js'
import { useAuth } from '../../context/useAuth.js'
import { Card, PageHeader, StatusPill, TableWrap, Td, Th } from '../../components/project-specific/ui.jsx'
import { fmtDate } from '../../utils/format.js'
import { dshort } from '../../utils/lookup.js'

export default function PatientPrescriptions() {
  const { user } = useAuth()
  const db = useData()
  const rows = db.prescriptions.filter((r) => r.patientId === user.patientId).sort((a, b) => b.date.localeCompare(a.date))
  const active = rows.filter((r) => r.status === 'Active')
  return (
    <>
      <PageHeader title="Prescriptions" subtitle="Medicines prescribed to you" />
      <Card title="Active Prescriptions" className="mb-5">
        {active.length === 0 && <p className="text-body text-muted">No active prescriptions.</p>}
        <ul className="space-y-3 border-l-2 border-divider pl-4">{active.map((r) => <li key={r.id}><p className="text-body font-medium text-slate-900">{r.medicine}</p><p className="text-label text-muted">{r.frequency} · {r.duration}</p></li>)}</ul>
      </Card>
      <Card title="Prescription History">
        <TableWrap><thead><tr><Th>ID</Th><Th>Date</Th><Th>Medicine</Th><Th>Frequency</Th><Th>Duration</Th><Th>Doctor</Th><Th>Status</Th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><Td>{r.id}</Td><Td>{fmtDate(r.date)}</Td><Td>{r.medicine}</Td><Td>{r.frequency}</Td><Td>{r.duration}</Td><Td>{dshort(db, r.doctorId)}</Td><Td><StatusPill status={r.status} /></Td></tr>)}
            {rows.length === 0 && <tr><Td colSpan={7} className="text-muted">No prescriptions yet.</Td></tr>}</tbody></TableWrap>
      </Card>
    </>
  )
}
