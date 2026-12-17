import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, CalendarDays, FileText, Pill } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import InputField from '../../components/common/InputField.jsx'
import { Modal } from '../../components/common/Overlays.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import {
  doctorShortName,
  formatDisplayDate,
  getStatusBadgeProps,
} from '../../features/clinical/clinicalFormatters.js'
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
      <p className="mt-3 text-[24px] leading-8 font-bold text-[#0F172A]">{value}</p>
      <p className="mt-1 truncate text-[13px] text-muted">{caption}</p>
    </article>
  )
}

function BpTrendChart({ points = [] }) {
  if (points.length === 0) {
    return <p className="text-[13px] text-muted">No blood pressure readings recorded yet.</p>
  }

  const width = 460
  const height = 135
  const padX = 28
  const padY = 18
  const values = points.map((p) => p.systolic)
  const minVal = Math.min(...values) - 6
  const maxVal = Math.max(...values) + 6
  const range = Math.max(1, maxVal - minVal)

  const coords = points.map((p, idx) => {
    const x = padX + (idx / Math.max(1, points.length - 1)) * (width - padX * 2)
    const y = padY + ((maxVal - p.systolic) / range) * (height - padY * 2)
    return { ...p, x, y }
  })

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ')

  return (
    <div className="mt-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-36 w-full overflow-visible"
        role="img"
        aria-label="Blood Pressure Trend (Systolic)"
      >
        <polyline
          fill="none"
          stroke="#2563EB"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
        />
        {coords.map((c) => (
          <g key={c.month}>
            <circle cx={c.x} cy={c.y} r="5" fill="#2563EB" />
            <title>{`${c.month}: ${c.systolic} mmHg`}</title>
          </g>
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-4 text-[12px] text-muted">
        {coords.map((c) => (
          <span key={c.month}>{c.month}</span>
        ))}
      </div>
    </div>
  )
}

export default function PatientDashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const {
    appointments,
    consultations,
    prescriptions,
    fetchRecordForPatient,
    bookAppointment,
  } = useClinical()

  const [record, setRecord] = useState(null)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [bookingForm, setBookingForm] = useState({
    date: '2027-01-06',
    time: '10:00',
    type: 'Follow-up',
    doctorName: 'Dr. Kamal Silva',
    reason: '',
  })
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    let cancelled = false
    if (!user?.id) return
    fetchRecordForPatient(user.id).then((data) => {
      if (!cancelled) setRecord(data)
    })
    return () => {
      cancelled = true
    }
  }, [user?.id, fetchRecordForPatient])

  const firstName = useMemo(() => {
    const parts = (user?.name || 'Patient').trim().split(/\s+/)
    return parts[0] || 'Patient'
  }, [user?.name])

  const upcomingAppointments = useMemo(
    () =>
      appointments.filter(
        (a) => a.status === 'Scheduled' || a.status === 'Confirmed' || a.status === 'Checked in',
      ),
    [appointments],
  )

  const nextApt = upcomingAppointments[0] || appointments[0] || null
  const activePrescriptions = useMemo(
    () => prescriptions.filter((rx) => rx.status === 'Active'),
    [prescriptions],
  )
  const latestConsult = consultations[0] || null

  const recentActivities = useMemo(() => {
    const latestRx = prescriptions[0]
    return [
      latestRx && {
        id: `pa-${latestRx.id}`,
        title: `Prescription ${latestRx.id} issued`,
        meta: `${formatDisplayDate(latestRx.date)} · ${doctorShortName(latestRx.doctorName)}`,
        to: '/patient/prescriptions',
      },
      latestConsult && {
        id: `pa-${latestConsult.id}`,
        title: `Diagnosis recorded: ${(latestConsult.diagnosis || latestConsult.chiefComplaint).split('(')[0].trim()}`,
        meta: formatDisplayDate(latestConsult.date),
        to: '/patient/consultations',
      },
      nextApt && {
        id: `pa-${nextApt.id}`,
        title: `Appointment scheduled for ${formatDisplayDate(nextApt.date, false)}`,
        meta: `${nextApt.doctorName} · ${nextApt.time}`,
        to: '/patient/consultations',
      },
    ].filter(Boolean)
  }, [prescriptions, latestConsult, nextApt])

  async function submitAppointment(event) {
    event.preventDefault()
    if (!bookingForm.reason.trim()) return
    const created = await bookAppointment({
      patientId: user.id,
      patientName: user.name,
      doctorId: 'DOC-001',
      doctorName: bookingForm.doctorName,
      date: bookingForm.date,
      time: bookingForm.time,
      type: bookingForm.type,
      reason: bookingForm.reason.trim(),
    })
    setBookingOpen(false)
    setBookingForm((prev) => ({ ...prev, reason: '' }))
    setFeedback(`Appointment ${created.id} booked for ${formatDisplayDate(created.date)}.`)
  }

  const summary = record?.healthSummary || {
    medicationAdherence: 92,
    followUpsAttended: 75,
    bpGoalProgress: 40,
    bpGoalLabel: 'Goal: BP below 130',
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">
            Welcome, {firstName}
          </h1>
          <p className="mt-1 text-body text-muted">
            Here is a summary of your health information
          </p>
        </div>
        <Button onClick={() => setBookingOpen(true)}>Book Appointment</Button>
      </div>

      {feedback && (
        <Feedback type="success" message={feedback} onClose={() => setFeedback('')} />
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Upcoming Appointment"
          value={nextApt ? formatDisplayDate(nextApt.date, false) : 'None'}
          caption={
            nextApt
              ? `${doctorShortName(nextApt.doctorName)} · ${nextApt.time}`
              : 'No appointments scheduled'
          }
          icon={CalendarDays}
        />
        <KpiCard
          label="Recent Diagnosis"
          value={
            latestConsult?.diagnosis
              ? latestConsult.diagnosis.split('(')[0].trim()
              : 'None recorded'
          }
          caption={latestConsult ? formatDisplayDate(latestConsult.date) : '—'}
          icon={Activity}
        />
        <KpiCard
          label="Active Prescriptions"
          value={activePrescriptions.length}
          caption={
            activePrescriptions[0]?.medicines.map((m) => m.name).join(', ') ||
            'No active medicines'
          }
          icon={Pill}
        />
        <KpiCard
          label="Consultations"
          value={consultations.length}
          caption="Past & ongoing records"
          icon={FileText}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-[12px] border border-divider bg-white p-5 lg:col-span-2">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">
            Blood Pressure Trend (Systolic)
          </h2>
          <BpTrendChart points={record?.bpTrend} />
        </article>

        <article className="rounded-[12px] border border-divider bg-white p-5">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">Health Summary</h2>
          <div className="mt-5 flex flex-col gap-5">
            <div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-body-text">Medication adherence</span>
                <span className="text-muted">{summary.medicationAdherence}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-table-header">
                <div
                  className="h-full rounded-full bg-success"
                  style={{ width: `${summary.medicationAdherence}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-body-text">Follow-ups attended</span>
                <span className="text-muted">{summary.followUpsAttended}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-table-header">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${summary.followUpsAttended}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-body-text">{summary.bpGoalLabel}</span>
                <span className="text-muted">{summary.bpGoalProgress}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-table-header">
                <div
                  className="h-full rounded-full bg-warning"
                  style={{ width: `${summary.bpGoalProgress}%` }}
                />
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <article className="rounded-[12px] border border-divider bg-white p-5">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">Recent Activities</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {recentActivities.map((act) => (
              <li key={act.id}>
                <button
                  type="button"
                  onClick={() => navigate(act.to)}
                  className="w-full border-l-2 border-primary/40 pl-3 text-left transition-colors hover:border-primary"
                >
                  <p className="text-[13px] font-medium text-body-text">{act.title}</p>
                  <p className="mt-0.5 text-[12px] text-muted">{act.meta}</p>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-divider pt-4">
            <p className="mb-2.5 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">
              Quick Actions
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" className="!h-9 !text-[12px]" onClick={() => navigate('/patient/medical-record')}>
                Medical Record
              </Button>
              <Button variant="secondary" className="!h-9 !text-[12px]" onClick={() => navigate('/patient/prescriptions')}>
                My Prescriptions
              </Button>
              <Button variant="secondary" className="!h-9 !text-[12px]" onClick={() => navigate('/patient/consultations')}>
                Consultations
              </Button>
              <Button variant="secondary" className="!h-9 !text-[12px]" onClick={() => navigate('/patient/profile')}>
                Update Profile
              </Button>
            </div>
          </div>
        </article>

        <article className="rounded-[12px] border border-divider bg-white p-5 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-section-heading font-semibold text-[#0F172A]">
              Recent Consultations &amp; Upcoming Visits
            </h2>
            <button
              type="button"
              onClick={() => navigate('/patient/consultations')}
              className="text-[13px] font-medium text-primary hover:text-primary-dark"
            >
              View all
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-table-header text-[12px] font-medium text-muted">
                  <th className="rounded-l-[6px] px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Reason</th>
                  <th className="px-3 py-2.5">Diagnosis / Status</th>
                  <th className="rounded-r-[6px] px-3 py-2.5">Doctor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {upcomingAppointments.slice(0, 2).map((apt) => {
                  const badge = getStatusBadgeProps(apt.status)
                  return (
                    <tr key={apt.id} className="bg-primary-light/15">
                      <td className="px-3 py-3 whitespace-nowrap font-medium text-body-text">
                        {formatDisplayDate(apt.date)} · {apt.time}
                      </td>
                      <td className="px-3 py-3 text-body-text">{apt.reason}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={badge.status} variant={badge.variant} label={badge.label} />
                      </td>
                      <td className="px-3 py-3 text-muted">{doctorShortName(apt.doctorName)}</td>
                    </tr>
                  )
                })}
                {consultations.slice(0, 4).map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate('/patient/consultations')}
                    className="cursor-pointer hover:bg-app-background"
                  >
                    <td className="px-3 py-3 whitespace-nowrap text-body-text">
                      {formatDisplayDate(c.date)}
                    </td>
                    <td className="px-3 py-3 text-body-text">{c.chiefComplaint}</td>
                    <td className="px-3 py-3 text-body-text">{c.diagnosis || 'Pending'}</td>
                    <td className="px-3 py-3 text-muted">{doctorShortName(c.doctorName)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <Modal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        title="Book Appointment"
      >
        <form onSubmit={submitAppointment} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InputField
              label="Preferred Date"
              type="date"
              required
              value={bookingForm.date}
              onChange={(v) => setBookingForm((prev) => ({ ...prev, date: v }))}
            />
            <InputField
              label="Preferred Time"
              type="time"
              required
              value={bookingForm.time}
              onChange={(v) => setBookingForm((prev) => ({ ...prev, time: v }))}
            />
          </div>
          <Select
            label="Doctor"
            value={bookingForm.doctorName}
            onChange={(v) => setBookingForm((prev) => ({ ...prev, doctorName: v }))}
            options={['Dr. Kamal Silva', 'Dr. Nimal Perera']}
          />
          <Select
            label="Appointment Type"
            value={bookingForm.type}
            onChange={(v) => setBookingForm((prev) => ({ ...prev, type: v }))}
            options={['Follow-up', 'New visit', 'Check-up']}
          />
          <InputField
            label="Reason for Visit"
            required
            value={bookingForm.reason}
            onChange={(v) => setBookingForm((prev) => ({ ...prev, reason: v }))}
            placeholder="e.g., Follow-up blood pressure check"
          />
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setBookingOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Booking</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
