import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useData from '../../context/useData.js'
import { useAuth } from '../../context/useAuth.js'
import { Card, DetailRow, PageHeader, StatusPill, TableWrap, Td, Th } from '../../components/project-specific/ui.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import { fmtDate } from '../../utils/format.js'
import { diagnosisOf, dshort, patientOf } from '../../utils/lookup.js'

export default function MedicalRecord() {
  const { user } = useAuth()
  const db = useData()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const p = patientOf(db, user.patientId)
  const rows = db.consultations.filter((c) => c.patientId === user.patientId && c.status === 'Completed')
    .map((c) => ({ c, d: diagnosisOf(db, c) }))
    .filter(({ c, d }) => `${c.complaint} ${d?.primary ?? ''} ${d?.icd ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.c.date.localeCompare(a.c.date))
  return (
    <>
      <PageHeader title="Medical Record" subtitle="Your health history on file" />
      <div className="grid gap-5 xl:grid-cols-[1fr_2fr]">
        <Card title="Summary"><dl><DetailRow label="Patient ID">{p.id}</DetailRow><DetailRow label="Age / sex">{p.age || '—'} · {p.gender || '—'}</DetailRow><DetailRow label="Blood group">{p.blood || '—'}</DetailRow><DetailRow label="Allergies">{p.allergies}</DetailRow><DetailRow label="Conditions">{p.conditions}</DetailRow></dl></Card>
        <Card title="Diagnoses & Treatments">
          <div className="mb-4 max-w-sm"><SearchBar value={q} onChange={setQ} placeholder="Search your records..." /></div>
          <TableWrap><thead><tr><Th>Date</Th><Th>Diagnosis</Th><Th>Treatment</Th><Th>Doctor</Th><Th>Status</Th></tr></thead>
            <tbody>{rows.map(({ c, d }) => <tr key={c.id}><Td>{fmtDate(c.date)}</Td><Td>{d ? `${d.primary} (${d.icd})` : '—'}</Td><Td>{d?.treatment || '—'}</Td><Td>{dshort(db, c.doctorId)}</Td><Td>{d && <StatusPill status={d.status} />}</Td></tr>)}
              {rows.length === 0 && <tr><Td colSpan={5} className="text-muted">No records found.</Td></tr>}</tbody></TableWrap>
        </Card>
      </div>
    </>
  )
}
