import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, ClipboardList, Users } from 'lucide-react'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { doctorLastName, getStatusBadgeProps } from '../../features/clinical/clinicalFormatters.js'
import { weeklyConsultationsSeries } from '../../features/clinical/mockClinicalData.js'
import useClinical from '../../features/clinical/useClinical.js'
import useAuth from '../../hooks/useAuth.js'

function KpiCard({ label, value, caption, icon: Icon }) {
  return (
    <article className="rounded-[12px] border border-divider bg-white p-5">
      <div className="flex items-center gap-2.5 text-muted">
        <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-primary-light text-primary">
          <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </span>
        <span className="text-[13px] font-medium">{label}</span>
      </div>
      <p className="mt-3 text-[28px] leading-8 font-bold text-[#0F172A]">{value}</p>
      <p className="mt-1 text-[13px] text-muted">{caption}</p>
    </article>
  )
}

export default function DoctorDashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { appointments, consultations, prescriptions, loading } = useClinical()

  const todayAppointments = useMemo(() => {
    const activeDay = appointments.filter((apt) => apt.date === '2026-12-17')
    return activeDay.length > 0 ? activeDay : appointments.slice(0, 5)
  }, [appointments])

  const remainingToday = todayAppointments.filter(
    (apt) => apt.status === 'Scheduled' || apt.status === 'Checked in',
  ).length

  const pendingConsultations = consultations.filter(
    (cn) => cn.status === 'In progress' || cn.status === 'Notes pending',
  ).length

  const statusBreakdown = useMemo(() => {
    const total = consultations.length || 1
    const completed = consultations.filter((c) => c.status === 'Completed').length
    const notesPending = consultations.filter(
      (c) => c.status === 'Notes pending' || c.status === 'In progress',
    ).length
    const followUpsDue = consultations.filter((c) => Boolean(c.followUpDate)).length

    return [
      { label: 'Completed', pct: Math.round((completed / total) * 100), color: 'bg-success' },
      { label: 'Notes pending', pct: Math.round((notesPending / total) * 100), color: 'bg-warning' },
      { label: 'Follow-ups due', pct: Math.round((followUpsDue / total) * 100), color: 'bg-primary' },
    ]
  }, [consultations])

  const maxWeekly = Math.max(...weeklyConsultationsSeries.map((d) => d.count), 1)

  const recentActivities = useMemo(() => {
    const latestConsult = consultations[0]
    const latestRx = prescriptions[0]
    const cancelledApt = appointments.find((a) => a.status === 'Cancelled')
    return [
      latestConsult && {
        id: `act-${latestConsult.id}`,
        title: `Consultation ${latestConsult.id} started`,
        meta: `${latestConsult.patientName} · ${latestConsult.startedAt || '09:05'}`,
        to: `/doctor/consultations/${latestConsult.id}`,
      },
      latestRx && {
        id: `act-${latestRx.id}`,
        title: `Prescription ${latestRx.id} ${latestRx.status === 'Draft' ? 'drafted' : 'issued'}`,
        meta: `${latestRx.patientName} · ${latestRx.date}`,
        to: `/doctor/prescriptions/${latestRx.id}`,
      },
      {
        id: 'act-lab',
        title: 'Lab result reviewed',
        meta: 'Ruwan Wickramasinghe · HbA1c 6.4%',
        to: '/doctor/medical-records/PAT-2026-0138',
      },
      cancelledApt && {
        id: `act-${cancelledApt.id}`,
        title: `Appointment ${cancelledApt.id} cancelled`,
        meta: `${cancelledApt.patientName} · ${cancelledApt.date}`,
        to: `/doctor/appointments/${cancelledApt.id}`,
      },
    ].filter(Boolean)
  }, [appointments, consultations, prescriptions])

  const todayLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-main-heading font-semibold text-[#0F172A]">
          Welcome back, Dr. {doctorLastName(user?.name)}
        </h1>
        <p className="mt-1 text-body text-muted">
          Here is your clinic overview for {todayLabel}
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Today's Appointments"
          value={loading ? '—' : todayAppointments.length}
          caption={`${remainingToday} remaining`}
          icon={CalendarDays}
        />
        <KpiCard
          label="Patients Seen (Week)"
          value={loading ? '—' : 48}
          caption="+8% vs last week"
          icon={Users}
        />
        <KpiCard
          label="Pending Consultations"
          value={loading ? '—' : pendingConsultations}
          caption="Notes to complete"
          icon={ClipboardList}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-[12px] border border-divider bg-white p-5 lg:col-span-2">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">
            Consultations This Week
          </h2>
          <div className="mt-6 flex h-44 items-end justify-between gap-2 sm:gap-4">
            {weeklyConsultationsSeries.map((entry) => {
              const heightPct = Math.max(14, Math.round((entry.count / maxWeekly) * 100))
              return (
                <div key={entry.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      title={`${entry.day}: ${entry.count} consultations`}
                      style={{ height: `${heightPct}%` }}
                      className="w-full rounded-t-[6px] bg-primary transition-colors hover:bg-primary-dark"
                    />
                  </div>
                  <span className="text-[12px] text-muted">{entry.day}</span>
                </div>
              )
            })}
          </div>
        </article>

        <article className="rounded-[12px] border border-divider bg-white p-5">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">
            Consultation Status
          </h2>
          <div className="mt-5 flex flex-col gap-5">
            {statusBreakdown.map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-body-text">{item.label}</span>
                  <span className="text-muted">{item.pct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-table-header">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <article className="rounded-[12px] border border-divider bg-white p-5">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">Recent Activities</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {recentActivities.map((activity) => (
              <li key={activity.id}>
                <button
                  type="button"
                  onClick={() => navigate(activity.to)}
                  className="w-full border-l-2 border-primary/40 pl-3 text-left transition-colors hover:border-primary"
                >
                  <p className="text-[13px] font-medium text-body-text">{activity.title}</p>
                  <p className="mt-0.5 text-[12px] text-muted">{activity.meta}</p>
                </button>
              </li>
            ))}
          </ul>
        </article>

        <article className="rounded-[12px] border border-divider bg-white p-5 xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Recent Records – Today&apos;s Appointments
            </h2>
            <button
              type="button"
              onClick={() => navigate('/doctor/appointments')}
              className="text-[13px] font-medium text-primary hover:text-primary-dark"
            >
              View all
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="bg-table-header text-[12px] font-medium text-muted">
                  <th className="rounded-l-[6px] px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Patient</th>
                  <th className="px-3 py-2.5">Reason</th>
                  <th className="rounded-r-[6px] px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider text-[13px]">
                {todayAppointments.slice(0, 5).map((apt) => {
                  const badge = getStatusBadgeProps(apt.status)
                  return (
                    <tr
                      key={apt.id}
                      onClick={() => navigate(`/doctor/appointments/${apt.id}`)}
                      className="cursor-pointer transition-colors hover:bg-app-background"
                    >
                      <td className="px-3 py-3 font-medium text-body-text">{apt.time}</td>
                      <td className="px-3 py-3 font-medium text-body-text">{apt.patientName}</td>
                      <td className="px-3 py-3 text-muted">{apt.reason}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={badge.status} variant={badge.variant} label={badge.label} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </div>
  )
}
