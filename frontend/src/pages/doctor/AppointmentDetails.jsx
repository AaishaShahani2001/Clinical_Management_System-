import { Navigate, useNavigate, useParams } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import Card from '../../components/project-specific/Card.jsx'
import DetailList from '../../components/project-specific/DetailList.jsx'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'
import { patientProfiles } from '../../data/mockData.js'
import { initials, statusVariant } from '../../utils/helpers.js'

export default function AppointmentDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { appointments, startConsultation } = useClinic()
  const appt = appointments.find((a) => a.id === id)
  if (!appt) return <Navigate to="/doctor/appointments" replace />

  const p = patientProfiles[appt.patientId] ?? { name: appt.patient, age: '—', gender: '—', bloodGroup: '—', phone: '—', allergies: '—', conditions: '—', notes: '' }
  const canStart = ['Scheduled', 'Checked in'].includes(appt.status)

  function start() {
    const cid = startConsultation(appt, 'Dr. N. Perera')
    navigate(`/doctor/consultations/${cid}`)
  }

  return (
    <>
      <PageHeader
        title={`Appointment ${appt.id}`} subtitle="Patient information & appointment details"
        actions={<>
          <Button variant="secondary" onClick={() => navigate('/doctor/appointments')}>Back</Button>
          <Button onClick={start} disabled={!canStart} title={canStart ? undefined : `Cannot start: appointment is ${appt.status}`}>Start Consultation</Button>
        </>}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Patient Summary">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-light font-semibold text-primary">{initials(p.name)}</span>
            <div>
              <p className="font-semibold text-slate-900">{p.name}</p>
              <p className="text-label text-muted">{appt.patientId} · {p.age} yrs · {p.gender}</p>
            </div>
          </div>
          <DetailList items={[['Blood group', p.bloodGroup], ['Phone', p.phone], ['Allergies', p.allergies], ['Conditions', p.conditions]]} />
        </Card>
        <Card title="Appointment Details">
          <DetailList items={[
            ['Date & time', `${appt.date} · ${appt.time}`],
            ['Type', appt.type],
            ['Reason', appt.reason],
            ['Status', <StatusBadge key="s" label={appt.status} variant={statusVariant(appt.status)} />],
            ['Doctor', user.name],
            ['Notes', p.notes],
          ]} />
        </Card>
      </div>
    </>
  )
}
