import { useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import useData from '../../context/useData.js'
import { useAuth } from '../../context/useAuth.js'
import { issuePrescription, setPrescriptionStatus } from '../../services/actions.js'
import { Card, PageHeader, StatusPill, TableWrap, Td, Th } from '../../components/project-specific/ui.jsx'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'
import Select from '../../components/common/Select.jsx'
import { Modal } from '../../components/common/Overlays.jsx'
import { fmtDate } from '../../utils/format.js'
import { pname } from '../../utils/lookup.js'

export default function Prescriptions() {
  const { user } = useAuth()
  const db = useData()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ patientId: '', medicine: '', frequency: 'Once daily', duration: '30 days' })
  const [err, setErr] = useState('')
  const rows = db.prescriptions.filter((r) => r.doctorId === user.doctorId && r.status === 'Active')
  const allergy = db.patients.find((p) => p.id === f.patientId)?.allergies

  const issue = () => {
    if (!f.patientId || !f.medicine.trim()) return setErr('Select a patient and enter the medicine.')
    const id = issuePrescription({ ...f, doctorId: user.doctorId })
    toast.success(`${id} issued`); setOpen(false); setF({ patientId: '', medicine: '', frequency: 'Once daily', duration: '30 days' }); setErr('')
  }

  return (
    <>
      <PageHeader title="Prescriptions" subtitle="Active prescriptions you have issued" actions={<Button icon={<Plus />} onClick={() => setOpen(true)}>New Prescription</Button>} />
      <Card>
        <TableWrap><thead><tr><Th>ID</Th><Th>Patient</Th><Th>Medicine</Th><Th>Frequency</Th><Th>Duration</Th><Th>Issued</Th><Th>Status</Th><Th>Action</Th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><Td>{r.id}</Td><Td className="font-medium">{pname(db, r.patientId)}</Td><Td>{r.medicine}</Td><Td>{r.frequency}</Td><Td>{r.duration}</Td><Td>{fmtDate(r.date)}</Td><Td><StatusPill status={r.status} /></Td><Td><Button variant="secondary" className="h-[34px]" onClick={() => { setPrescriptionStatus(r.id, 'Completed'); toast.success(`${r.id} marked completed`) }}>Mark completed</Button></Td></tr>)}
            {rows.length === 0 && <tr><Td colSpan={8} className="text-muted">No active prescriptions.</Td></tr>}</tbody></TableWrap>
      </Card>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="New Prescription" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={issue}>Issue prescription</Button></>}>
        <div className="space-y-4">
          <Select label="Patient" required placeholder="Select a patient" value={f.patientId} onChange={(v) => setF({ ...f, patientId: v })} options={db.patients.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))} helperText={allergy && allergy !== 'None' ? `Known allergy: ${allergy}` : undefined} />
          <InputField label="Medicine & strength" required placeholder="e.g. Amlodipine 5 mg" value={f.medicine} onChange={(v) => setF({ ...f, medicine: v })} />
          <Select label="Frequency" value={f.frequency} onChange={(v) => setF({ ...f, frequency: v })} options={['Once daily', 'Twice daily', 'Three times daily', 'As needed']} />
          <InputField label="Duration" value={f.duration} onChange={(v) => setF({ ...f, duration: v })} />
          {err && <p role="alert" className="text-label text-danger">{err}</p>}
        </div>
      </Modal>
    </>
  )
}
