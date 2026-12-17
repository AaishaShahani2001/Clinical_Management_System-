import { useState } from 'react'
import { toast } from 'react-toastify'
import useData from '../../context/useData.js'
import { bookAppointment } from '../../services/actions.js'
import { Modal } from '../common/Overlays.jsx'
import Button from '../common/Button.jsx'
import Select from '../common/Select.jsx'
import InputField from '../common/InputField.jsx'
import DatePicker from '../common/DatePicker.jsx'
import { TODAY } from '../../services/store.js'

/** patientId given -> patient booking for self. Without it, staff can choose the patient. */
export default function BookAppointmentModal({ isOpen, onClose, patientId }) {
  const db = useData()
  const [f, setF] = useState({ patientId: patientId ?? '', doctorId: '', date: '', time: '09:00', type: 'New visit', reason: '' })
  const [errs, setErrs] = useState({})
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))

  const submit = () => {
    const n = {}
    if (!f.patientId) n.patientId = 'Select a patient.'
    if (!f.doctorId) n.doctorId = 'Select a doctor.'
    if (!f.date) n.date = 'Choose a date.'
    else if (f.date < TODAY) n.date = 'Date cannot be in the past.'
    if (!f.reason.trim()) n.reason = 'Tell us the reason for the visit.'
    setErrs(n)
    if (Object.keys(n).length) return
    const id = bookAppointment({ ...f, patientId: patientId ?? f.patientId })
    toast.success(`Appointment ${id} booked`)
    setF({ patientId: patientId ?? '', doctorId: '', date: '', time: '09:00', type: 'New visit', reason: '' })
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Book Appointment" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>Book appointment</Button></>}>
      <div className="space-y-4">
        {!patientId && <Select label="Patient" required placeholder="Select a patient" value={f.patientId} onChange={set('patientId')} error={errs.patientId} options={db.patients.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))} />}
        <Select label="Doctor" required placeholder="Select a doctor" value={f.doctorId} onChange={set('doctorId')} error={errs.doctorId} options={db.doctors.map((d) => ({ value: d.id, label: `${d.name} – ${d.specialty}` }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <DatePicker label="Date" required min={TODAY} value={f.date} onChange={set('date')} error={errs.date} />
          <div><label htmlFor="bt" className="mb-1.5 block text-label font-medium">Time</label><input id="bt" type="time" value={f.time} onChange={(e) => set('time')(e.target.value)} className="h-[42px] w-full rounded-[6px] border border-input-border px-3 text-body" /></div>
        </div>
        <Select label="Type" value={f.type} onChange={set('type')} options={['New visit', 'Follow-up', 'Check-up', 'Review']} />
        <InputField label="Reason for visit" required value={f.reason} onChange={set('reason')} error={errs.reason} placeholder="e.g. Persistent cough" />
      </div>
    </Modal>
  )
}
