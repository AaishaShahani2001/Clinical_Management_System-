import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useData from '../../context/useData.js'
import { useAuth } from '../../context/useAuth.js'
import { Avatar, Card, DetailRow, PageHeader, StatusPill, TableWrap, Td, Th } from '../../components/project-specific/ui.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import { fmtDate } from '../../utils/format.js'
import { diagnosisOf } from '../../utils/lookup.js'

export default function MedicalRecords() {
  const { user } = useAuth()
  const db = useData()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [selected, setSelected] = useState(null)
  // patients this doctor has appointments or consultations with
  const ids = new Set([...db.appointments.filter((a) => a.doctorId === user.doctorId).map((a) => a.patientId), ...db.consultations.filter((c) => c.doctorId === user.doctorId).map((c) => c.patientId)])
  const rows = db.patients.filter((p) => ids.has(p.id) && `${p.name} ${p.id} ${p.conditions}`.toLowerCase().includes(q.toLowerCase()))
  const sel = rows.find((p) => p.id === selected) ?? rows[0]
  const history = sel ? db.consultations.filter((c) => c.patientId === sel.id && c.status === 'Completed').sort((a, b) => b.date.localeCompare(a.date)) : []
  const rx = sel ? db.prescriptions.filter((r) => r.patientId === sel.id) : []

  return (
    <>
      <PageHeader title="Medical Records" subtitle="Patient records for your appointments and consultations" />
      <div className="grid gap-5 xl:grid-cols-[1fr_1.3fr]">
        <Card title="Patients">
          <div className="mb-4"><SearchBar value={q} onChange={setQ} placeholder="Search patients, records..." /></div>
          <TableWrap><thead><tr><Th>ID</Th><Th>Patient</Th><Th>Conditions</Th></tr></thead>
            <tbody>{rows.map((p) => <tr key={p.id} onClick={() => setSelected(p.id)} className={`cursor-pointer ${sel?.id === p.id ? 'bg-primary-light/50' : 'hover:bg-app-background'}`}><Td>{p.id}</Td><Td className="font-medium">{p.name}</Td><Td>{p.conditions}</Td></tr>)}
              {rows.length === 0 && <tr><Td colSpan={3} className="text-muted">No patients found.</Td></tr>}</tbody></TableWrap>
        </Card>
        {sel && (
          <div className="space-y-5">
            <Card title="Patient Record">
              <div className="mb-3 flex items-center gap-3"><Avatar name={sel.name} className="size-11" /><div><p className="font-semibold text-slate-900">{sel.name}</p><p className="text-label text-muted">{sel.id} · {sel.age} yrs · {sel.gender}</p></div></div>
              <dl><DetailRow label="Blood group">{sel.blood || '—'}</DetailRow><DetailRow label="Phone">{sel.phone || '—'}</DetailRow><DetailRow label="Allergies">{sel.allergies}</DetailRow><DetailRow label="Conditions">{sel.conditions}</DetailRow></dl>
            </Card>
            <Card title="Consultations & Diagnoses">
              <TableWrap><thead><tr><Th>Date</Th><Th>Complaint</Th><Th>Diagnosis</Th></tr></thead>
                <tbody>{history.map((c) => { const d = diagnosisOf(db, c); return <tr key={c.id}><Td>{fmtDate(c.date)}</Td><Td>{c.complaint}</Td><Td>{d ? `${d.primary} (${d.icd})` : '—'}</Td></tr> })}{history.length === 0 && <tr><Td colSpan={3} className="text-muted">No completed consultations.</Td></tr>}</tbody></TableWrap>
            </Card>
            <Card title="Prescriptions">
              <TableWrap><thead><tr><Th>ID</Th><Th>Medicine</Th><Th>Status</Th></tr></thead>
                <tbody>{rx.map((r) => <tr key={r.id}><Td>{r.id}</Td><Td>{r.medicine}</Td><Td><StatusPill status={r.status} /></Td></tr>)}{rx.length === 0 && <tr><Td colSpan={3} className="text-muted">No prescriptions.</Td></tr>}</tbody></TableWrap>
            </Card>
          </div>
        )}
      </div>
    </>
  )
}
