import { useState } from 'react'
import useData from '../../context/useData.js'
import { useAuth } from '../../context/useAuth.js'
import { Card, DetailRow, PageHeader, StatusPill, TableWrap, Td, Th } from '../../components/project-specific/ui.jsx'
import { fmtDate } from '../../utils/format.js'
import { diagnosisOf, dshort, rxOfConsultation } from '../../utils/lookup.js'

export default function PatientConsultations() {
  const { user } = useAuth()
  const db = useData()
  const [selected, setSelected] = useState(null)
  const rows = db.consultations.filter((c) => c.patientId === user.patientId && c.status !== 'Cancelled').sort((a, b) => b.date.localeCompare(a.date))
  const sel = rows.find((c) => c.id === selected) ?? rows[0]
  const dx = sel && diagnosisOf(db, sel)
  const rx = sel && rxOfConsultation(db, sel.id)
  return (
    <>
      <PageHeader title="Consultations" subtitle="Your visits with our doctors" />
      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <Card title="All Consultations">
          <TableWrap><thead><tr><Th>ID</Th><Th>Date</Th><Th>Reason</Th><Th>Doctor</Th><Th>Status</Th></tr></thead>
            <tbody>{rows.map((c) => <tr key={c.id} onClick={() => setSelected(c.id)} className={`cursor-pointer ${sel?.id === c.id ? 'bg-primary-light/50' : 'hover:bg-app-background'}`}><Td>{c.id}</Td><Td>{fmtDate(c.date)}</Td><Td>{c.complaint}</Td><Td>{dshort(db, c.doctorId)}</Td><Td><StatusPill status={c.status} /></Td></tr>)}
              {rows.length === 0 && <tr><Td colSpan={5} className="text-muted">No consultations yet.</Td></tr>}</tbody></TableWrap>
        </Card>
        {sel && <Card title={`Consultation ${sel.id}`}><dl><DetailRow label="Date">{fmtDate(sel.date)}</DetailRow><DetailRow label="Complaint">{sel.complaint}</DetailRow><DetailRow label="Vitals">{sel.vitals || '—'}</DetailRow><DetailRow label="Diagnosis">{dx ? `${dx.primary} (${dx.icd})` : 'Not recorded yet'}</DetailRow><DetailRow label="Treatment">{dx?.treatment || '—'}</DetailRow><DetailRow label="Advice">{dx?.advice || '—'}</DetailRow><DetailRow label="Follow-up">{dx?.followUp ? fmtDate(dx.followUp) : 'None required'}</DetailRow><DetailRow label="Prescription">{rx?.id ?? 'None'}</DetailRow></dl></Card>}
      </div>
    </>
  )
}
