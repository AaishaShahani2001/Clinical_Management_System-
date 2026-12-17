import { CalendarDays, ClipboardList, Users } from 'lucide-react'
import Card from '../../components/project-specific/Card.jsx'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import SimpleTable from '../../components/project-specific/SimpleTable.jsx'
import StatCard from '../../components/project-specific/StatCard.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'
import { doctorActivities, TODAY_LABEL, weeklyConsultations } from '../../data/mockData.js'
import { doctorShortName, statusVariant } from '../../utils/helpers.js'

export default function DoctorDashboard() {
  const { user } = useAuth()
  const { appointments, consultations } = useClinic()
  const today = appointments.filter((a) => a.date === '02 Dec 2026').sort((a, b) => a.time.localeCompare(b.time))
  const remaining = today.filter((a) => ['Scheduled', 'Checked in'].includes(a.status)).length
  const pendingNotes = consultations.filter((c) => c.status === 'Notes pending').length + 2
  const max = Math.max(...weeklyConsultations.map((d) => d.value))
  const bars = [
    { label: 'Completed', value: 62, color: 'bg-success' },
    { label: 'Notes pending', value: 24, color: 'bg-warning' },
    { label: 'Follow-ups due', value: 14, color: 'bg-primary' },
  ]

  return (
    <>
      <PageHeader title={`Welcome back, ${doctorShortName(user.name)}`} subtitle={`Here is your clinic overview for ${TODAY_LABEL}`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarDays} label="Today's Appointments" value={today.length + 7} sub={`${remaining + 1} remaining`} />
        <StatCard icon={Users} label="Patients Seen (Week)" value="48" sub="+8% vs last week" />
        <StatCard icon={ClipboardList} label="Pending Consultations" value={pendingNotes} sub="Notes to complete" />
        <StatCard icon={ClipboardList} label="Prescriptions Issued" value="9" sub="This week" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Card title="Consultations This Week">
          <div className="flex h-[190px] items-end justify-between gap-3 pt-4">
            {weeklyConsultations.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                <div title={`${d.value} consultations`} className="w-full max-w-[78px] rounded-t-md bg-primary" style={{ height: `${(d.value / max) * 150}px` }} />
                <span className="text-label text-muted">{d.day}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Consultation Status">
          <div className="space-y-5 pt-2">
            {bars.map((b) => (
              <div key={b.label}>
                <div className="mb-1 flex justify-between text-body"><span>{b.label}</span><span className="text-muted">{b.value}%</span></div>
                <div className="h-2 rounded-full bg-divider"><div className={`h-2 rounded-full ${b.color}`} style={{ width: `${b.value}%` }} /></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <Card title="Recent Activities">
          <ul className="space-y-4 border-l-2 border-divider pl-4">
            {doctorActivities.map((a) => (
              <li key={a.title}>
                <p className="text-body font-medium text-slate-900">{a.title}</p>
                <p className="text-label text-muted">{a.meta}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Recent Records – Today's Appointments">
          <SimpleTable
            rowKey={(r) => r.id}
            rows={today.slice(0, 5)}
            columns={[
              { key: 'time', header: 'Time' },
              { key: 'patient', header: 'Patient' },
              { key: 'reason', header: 'Reason' },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge label={r.status} variant={statusVariant(r.status)} /> },
            ]}
          />
        </Card>
      </div>
    </>
  )
}
