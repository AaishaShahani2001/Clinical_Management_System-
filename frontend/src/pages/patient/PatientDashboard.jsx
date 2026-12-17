import { useNavigate } from 'react-router-dom'
import { CalendarDays, ClipboardList, FileText, Pill, Stethoscope } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import Card from '../../components/project-specific/Card.jsx'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import SimpleTable from '../../components/project-specific/SimpleTable.jsx'
import StatCard from '../../components/project-specific/StatCard.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'
import { patientData } from '../../data/mockData.js'
import { firstName, statusVariant } from '../../utils/helpers.js'

function BpChart({ points }) {
  const W = 720, H = 220, pad = 40
  const vals = points.map((p) => p.value)
  const min = Math.min(...vals) - 4, max = Math.max(...vals) + 4
  const x = (i) => pad + (i * (W - pad * 2)) / (points.length - 1)
  const y = (v) => pad + ((max - v) / (max - min)) * (H - pad * 2 - 20)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[220px] w-full" role="img" aria-label="Systolic blood pressure trend">
      <path d={path} fill="none" stroke="#2563EB" strokeWidth="3" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={p.month}>
          <circle cx={x(i)} cy={y(p.value)} r="5" fill="#2563EB"><title>{`${p.month}: ${p.value} mmHg`}</title></circle>
          <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="13" fill="#64748B">{p.month}</text>
        </g>
      ))}
    </svg>
  )
}

export default function PatientDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { history } = useClinic()
  const data = patientData[user.patientId] ?? { upcoming: [], prescriptions: [], medicalRecords: 0, consultationsCount: 0, bpTrend: [], health: [], activities: [] }
  const mine = history.filter((h) => h.patientId === user.patientId)
  const last = mine[0]
  const next = data.upcoming[0]

  return (
    <>
      <PageHeader
        title={`Welcome, ${firstName(user.name)}`} subtitle="Here is a summary of your health information"
        actions={<Button onClick={() => navigate('/patient/book-appointment')}>Book Appointment</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarDays} label="Upcoming Appointment" value={next ? next.date.split(' · ')[0] : '—'} sub={next ? `${next.doctor.replace('Dr. Nimal', 'Dr.')} · ${next.date.split(' · ')[1]}` : 'None booked'} />
        <StatCard icon={Stethoscope} label="Recent Diagnosis" value={last ? last.diagnosis.replace(/\s*\(.*\)/, '').replace(/^essential /i, '').replace(/^./, (c) => c.toUpperCase()) : '—'} sub={last?.date ?? 'No diagnosis yet'} />
        <StatCard icon={Pill} label="Active Prescriptions" value={data.prescriptions.length} sub={data.prescriptions.map((p) => p.name.split(' ')[0]).join(', ') || 'None'} />
        <StatCard icon={ClipboardList} label="Consultations" value={mine.length ? data.consultationsCount : 0} sub="Last 12 months" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.9fr_1fr]">
        <Card title="Blood Pressure Trend (Systolic)">
          {data.bpTrend.length ? <BpChart points={data.bpTrend} /> : <p className="py-10 text-center text-body text-muted">No readings recorded yet.</p>}
        </Card>
        <Card title="Health Summary">
          {data.health.length ? (
            <div className="space-y-5 pt-1">
              {data.health.map((h) => (
                <div key={h.label}>
                  <div className="mb-1 flex justify-between text-body"><span>{h.label}</span><span className="text-muted">{h.value}%</span></div>
                  <div className="h-2 rounded-full bg-divider"><div className={`h-2 rounded-full ${h.color}`} style={{ width: `${h.value}%` }} /></div>
                </div>
              ))}
            </div>
          ) : <p className="py-10 text-center text-body text-muted">Your health summary will appear after your first consultation.</p>}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.7fr]">
        <Card title="Recent Activities">
          {data.activities.length ? (
            <ul className="space-y-4 border-l-2 border-divider pl-4">
              {data.activities.map((a) => (
                <li key={a.title}><p className="text-body font-medium text-slate-900">{a.title}</p><p className="text-label text-muted">{a.meta}</p></li>
              ))}
            </ul>
          ) : <p className="text-body text-muted">No recent activity.</p>}
        </Card>
        <Card title="Recent Consultations">
          <SimpleTable
            rowKey={(r) => r.id} rows={mine.slice(0, 4)} empty="No consultations yet."
            columns={[
              { key: 'date', header: 'Date' }, { key: 'reason', header: 'Reason' },
              { key: 'diagnosis', header: 'Diagnosis' }, { key: 'doctor', header: 'Doctor' },
            ]}
          />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.7fr_1fr]">
        <Card title="Upcoming Appointments">
          <SimpleTable
            rowKey={(r) => r.date} rows={data.upcoming} empty="No upcoming appointments."
            columns={[
              { key: 'date', header: 'Date' }, { key: 'doctor', header: 'Doctor' }, { key: 'type', header: 'Type' },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge label={r.status} variant={statusVariant(r.status)} showDot={false} /> },
            ]}
          />
        </Card>
        <Card title="Quick Actions">
          <div className="flex flex-col gap-3">
            <Button onClick={() => navigate('/patient/book-appointment')}>Book Appointment</Button>
            <Button variant="secondary" icon={<FileText />} onClick={() => navigate('/patient/medical-record')}>View Medical Record</Button>
            <Button variant="secondary" onClick={() => navigate('/patient/prescriptions')}>My Prescriptions</Button>
            <Button variant="secondary" onClick={() => navigate('/patient/profile')}>Update Profile</Button>
          </div>
        </Card>
      </div>
    </>
  )
}
