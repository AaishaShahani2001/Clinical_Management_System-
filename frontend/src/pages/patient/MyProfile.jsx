import { useState } from 'react'
import { toast } from 'react-toastify'
import useData from '../../context/useData.js'
import { useAuth } from '../../context/useAuth.js'
import { updatePatient } from '../../services/actions.js'
import { Avatar, Card, PageHeader } from '../../components/project-specific/ui.jsx'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'
import Select from '../../components/common/Select.jsx'
import { patientOf } from '../../utils/lookup.js'

export default function MyProfile() {
  const { user } = useAuth()
  const db = useData()
  const p = patientOf(db, user.patientId)
  const [f, setF] = useState({ name: p.name, age: p.age, gender: p.gender, blood: p.blood, phone: p.phone, allergies: p.allergies, conditions: p.conditions })
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  const save = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast.error('Name is required')
    updatePatient(p.id, { ...f, age: f.age === '' ? '' : Number(f.age) })
    toast.success('Profile updated')
  }
  return (
    <>
      <PageHeader title="My Profile" subtitle={`Patient ID ${p.id}`} />
      <Card>
        <div className="mb-5 flex items-center gap-3"><Avatar name={p.name} className="size-12" /><div><p className="font-semibold text-slate-900">{p.name}</p><p className="text-label text-muted">{user.email}</p></div></div>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <InputField label="Full name" required value={f.name} onChange={set('name')} />
          <InputField label="Phone" value={f.phone} onChange={set('phone')} />
          <InputField label="Age" type="number" min="0" value={f.age} onChange={set('age')} />
          <Select label="Gender" placeholder="Select" value={f.gender} onChange={set('gender')} options={['Male', 'Female', 'Other']} />
          <Select label="Blood group" placeholder="Select" value={f.blood} onChange={set('blood')} options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
          <InputField label="Allergies" value={f.allergies} onChange={set('allergies')} />
          <InputField className="sm:col-span-2" label="Known conditions" value={f.conditions} onChange={set('conditions')} />
          <div className="sm:col-span-2"><Button type="submit">Save profile</Button></div>
        </form>
      </Card>
    </>
  )
}
