import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useData from '../../context/useData.js'
import { useAuth } from '../../context/useAuth.js'
import { Card, PageHeader, StatusPill, TableWrap, Td, Th } from '../../components/project-specific/ui.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import Select from '../../components/common/Select.jsx'
import { fmtDate } from '../../utils/format.js'
import { pname } from '../../utils/lookup.js'

export default function RxHistory() {
  const { user } = useAuth()
  const db = useData()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [status, setStatus] = useState('All')
  const rows = db.prescriptions.filter((r) => r.doctorId === user.doctorId)
    .filter((r) => status === 'All' || r.status === status)
    .filter((r) => `${r.id} ${pname(db, r.patientId)} ${r.medicine}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <PageHeader title="Rx History" subtitle="Every prescription you have issued" />
      <Card>
        <div className="mb-4 grid gap-3 md:grid-cols-[1fr_200px]"><SearchBar value={q} onChange={setQ} placeholder="Search prescriptions..." /><Select value={status} onChange={setStatus} options={['All', 'Active', 'Completed']} /></div>
        <TableWrap><thead><tr><Th>ID</Th><Th>Date</Th><Th>Patient</Th><Th>Medicine</Th><Th>Frequency</Th><Th>Duration</Th><Th>Status</Th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><Td>{r.id}</Td><Td>{fmtDate(r.date)}</Td><Td>{pname(db, r.patientId)}</Td><Td>{r.medicine}</Td><Td>{r.frequency}</Td><Td>{r.duration}</Td><Td><StatusPill status={r.status} /></Td></tr>)}
            {rows.length === 0 && <tr><Td colSpan={7} className="text-muted">No prescriptions found.</Td></tr>}</tbody></TableWrap>
      </Card>
    </>
  )
}
