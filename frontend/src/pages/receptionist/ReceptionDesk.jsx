import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import useData from '../../context/useData.js'
import { checkIn } from '../../services/actions.js'
import { Card, PageHeader, StatusPill, TableWrap, Td, Th } from '../../components/project-specific/ui.jsx'
import BookAppointmentModal from '../../components/project-specific/BookAppointmentModal.jsx'
import Button from '../../components/common/Button.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import { TODAY } from '../../services/store.js'
import { fmtDate, fmtShortTime } from '../../utils/format.js'
import { dshort, pname, sortAppt } from '../../utils/lookup.js'

export default function ReceptionDesk({ all = false }) {
  const db = useData()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [book, setBook] = useState(false)
  const rows = db.appointments.filter((a) => all || a.date === TODAY)
    .filter((a) => `${a.id} ${pname(db, a.patientId)} ${a.reason}`.toLowerCase().includes(q.toLowerCase()))
    .sort(sortAppt)
  return (
    <>
      <PageHeader title={all ? 'All Appointments' : 'Reception Desk'} subtitle={all ? 'Every appointment in the clinic' : `Check patients in for ${fmtDate(TODAY)}`} actions={<Button icon={<Plus />} onClick={() => setBook(true)}>Book Appointment</Button>} />
      <Card>
        <div className="mb-4 max-w-sm"><SearchBar value={q} onChange={setQ} placeholder="Search appointments..." /></div>
        <TableWrap><thead><tr><Th>ID</Th><Th>Patient</Th><Th>Doctor</Th><Th>When</Th><Th>Reason</Th><Th>Status</Th><Th>Action</Th></tr></thead>
          <tbody>{rows.map((a) => <tr key={a.id}><Td>{a.id}</Td><Td className="font-medium">{pname(db, a.patientId)}</Td><Td>{dshort(db, a.doctorId)}</Td><Td>{fmtShortTime(a.date, a.time)}</Td><Td>{a.reason}</Td><Td><StatusPill status={a.status} /></Td>
            <Td>{['Scheduled', 'Confirmed'].includes(a.status) && a.date === TODAY ? <Button className="h-[34px]" onClick={() => { checkIn(a.id); toast.success(`${pname(db, a.patientId)} checked in`) }}>Check in</Button> : <span className="text-label text-muted">—</span>}</Td></tr>)}
            {rows.length === 0 && <tr><Td colSpan={7} className="text-muted">No appointments found.</Td></tr>}</tbody></TableWrap>
      </Card>
      <BookAppointmentModal isOpen={book} onClose={() => setBook(false)} />
    </>
  )
}
