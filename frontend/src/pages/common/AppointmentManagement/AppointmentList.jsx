/* Appointment List: search, filter and update appointments — Oshani
   Shared by the admin and receptionist portals. */

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import DatePicker from '../../../components/common/DatePicker.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import Table from '../../../components/common/Table.jsx'
import { AppointmentModal } from '../../../components/project-specific/AppointmentActions.jsx'
import AppointmentStatusBadge from '../../../components/project-specific/AppointmentStatusBadge.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import KpiCard from '../../../components/project-specific/KpiCard.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import {
  OPEN_STATUSES,
  apptAction,
  apptEnd,
  apptNextActions,
} from '../../../features/other-modules/appointmentStatus.js'
import { APPOINTMENT_STATUSES, loadData } from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import useAppointmentStatus from '../../../hooks/useAppointmentStatus.jsx'
import {
  addDays,
  DAYS,
  dayKey,
  downloadCsv,
  formatDate,
  formatTime,
  initials,
  nowMin,
  todayISO,
  toMinutes,
} from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'
import './AppointmentList.css'

const PAGE_SIZE = 8
const weekStart = (iso) => addDays(iso, -DAYS.indexOf(dayKey(iso)))
const isFuture = (a) => a.date > todayISO() || (a.date === todayISO() && toMinutes(a.time) > nowMin())

export default function AppointmentList() {
  const navigate = useNavigate()
  const paths = useAppointmentPaths()
  const [doctors] = useState(() => loadData('doctors'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const { setStatus, cancelModal } = useAppointmentStatus(appointments, setAppointments)

  const [status, setStatusFilter] = useState('All')
  const [q, setQ] = useState('')
  const [range, setRange] = useState('week')
  const [date, setDate] = useState(todayISO())
  const [doctorId, setDoctorId] = useState('')
  const [sort, setSort] = useState('date-asc')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    const onStorage = () => setAppointments(loadData('appointments'))
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const doctorById = (id) => doctors.find((d) => d.id === id)
  const doctorName = (id) => {
    const d = doctorById(id)
    return d ? `${d.title} ${d.fullName}` : 'Removed doctor'
  }
  const t = todayISO()

  /* ---------- KPIs (always for the whole clinic) ---------- */
  const todays = appointments.filter((a) => a.date === t && a.status !== 'Cancelled')
  const open = (a) => OPEN_STATUSES.includes(a.status)
  const toCome = todays.filter((a) => open(a) && isFuture(a)).length
  const next7 = appointments.filter((a) => open(a) && isFuture(a) && a.date <= addDays(t, 7)).length
  const checkedIn = appointments.filter((a) => a.status === 'Checked In').length
  const last30 = appointments.filter(
    (a) => a.date >= addDays(t, -30) && a.date <= t && ['Completed', 'Cancelled', 'No Show'].includes(a.status),
  )
  const missed = last30.filter((a) => a.status !== 'Completed').length
  const rate = last30.length ? Math.round((missed / last30.length) * 100) : 0

  /* ---------- Filtering ---------- */
  const matchesRange = (a) => {
    switch (range) {
      case 'today':
        return a.date === t
      case 'week':
        return a.date >= weekStart(t) && a.date <= addDays(weekStart(t), 6)
      case 'upcoming':
        return isFuture(a)
      case 'past':
        return !isFuture(a)
      case 'date':
        return a.date === date
      default:
        return true
    }
  }
  const ql = q.trim().toLowerCase()
  const base = appointments.filter(
    (a) =>
      matchesRange(a) &&
      (!doctorId || a.doctorId === doctorId) &&
      (!ql || [a.patientName, a.patientId, a.phone, a.id].some((v) => String(v).toLowerCase().includes(ql))),
  )

  const [key, dir] = sort.split('-')
  const sign = dir === 'asc' ? 1 : -1
  const when = (a) => a.date + a.time
  const list = base
    .filter((a) => status === 'All' || a.status === status)
    .sort((a, b) => {
      if (key === 'patient') return a.patientName.localeCompare(b.patientName) || when(a).localeCompare(when(b))
      if (key === 'doctor')
        return doctorName(a.doctorId).localeCompare(doctorName(b.doctorId)) || when(a).localeCompare(when(b))
      return when(a).localeCompare(when(b)) * sign
    })

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const start = (current - 1) * PAGE_SIZE
  const rows = list.slice(start, start + PAGE_SIZE)
  const resetPage = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  const changeRange = (value) => {
    setRange(value)
    if (value === 'upcoming') setSort('date-asc')
    if (value === 'past') setSort('date-desc')
    setPage(1)
  }

  /* ---------- CSV export ---------- */
  const exportCsv = () => {
    if (!list.length) {
      showToast('There are no appointments to export', 'error')
      return
    }
    const header = [
      'Appointment ID',
      'Date',
      'Start',
      'End',
      'Patient',
      'Patient ID',
      'Phone',
      'Doctor',
      'Specialization',
      'Type',
      'Reason',
      'Status',
    ]
    const data = list.map((a) => {
      const d = doctorById(a.doctorId)
      return [
        a.id,
        a.date,
        a.time,
        apptEnd(a),
        a.patientName,
        a.patientId,
        a.phone,
        doctorName(a.doctorId),
        d ? d.specialization : '',
        a.type,
        a.reason,
        a.status,
      ]
    })
    downloadCsv(`appointments-${todayISO()}.csv`, [header, ...data])
    showToast(`Exported ${list.length} appointment${list.length === 1 ? '' : 's'}`)
  }

  /* Quick status button for a row: Check In, Complete or Confirm. */
  const quickAction = (a) => {
    const next = apptNextActions(a)
    const quick = ['Checked In', 'Completed', 'Confirmed'].find(
      (s) => next.includes(s) && !(OPEN_STATUSES.includes(s) && a.status === 'Checked In'),
    )
    return quick ? { status: quick, ...apptAction(a, quick) } : null
  }

  const openAppt = appointments.find((a) => a.id === openId)

  const columns = [
    {
      key: 'id',
      label: 'APPOINTMENT',
      render: (a) => (
        <>
          <div className="appt-id">{a.id}</div>
          <div className="sub">{a.type}</div>
        </>
      ),
    },
    {
      key: 'patient',
      label: 'PATIENT',
      render: (a) => (
        <div className="person-cell">
          <div className="avatar">{initials(a.patientName)}</div>
          <div className="min-w-0">
            <div className="person-name">{a.patientName}</div>
            <div className="sub">
              {a.patientId} · {a.phone}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'doctor',
      label: 'DOCTOR',
      render: (a) => (
        <>
          <div>{doctorName(a.doctorId)}</div>
          <div className="sub">{doctorById(a.doctorId)?.specialization || '—'}</div>
        </>
      ),
    },
    {
      key: 'when',
      label: 'DATE & TIME',
      render: (a) => (
        <>
          <div className="when">
            {formatDate(a.date)}
            {a.date === t && <span className="today-pill">Today</span>}
          </div>
          <div className="sub">
            {formatTime(a.time)} – {formatTime(apptEnd(a))}
          </div>
        </>
      ),
    },
    { key: 'status', label: 'STATUS', render: (a) => <AppointmentStatusBadge status={a.status} /> },
    {
      key: 'actions',
      label: 'ACTIONS',
      align: 'right',
      render: (a) => {
        const act = quickAction(a)
        return (
          // stopPropagation: these buttons must not also open the popup
          <div className="row-actions" onClick={(e) => e.stopPropagation()}>
            {act && (
              <Button variant={act.variant} className="compact" onClick={() => setStatus(a, act.status)}>
                {act.label.replace('Mark ', '')}
              </Button>
            )}
            <ActionButton action="view" label={`Open ${a.id}`} onClick={() => navigate(paths.details(a.id))} />
            {OPEN_STATUSES.includes(a.status) && (
              <Button
                variant="secondary"
                className="icon-only"
                icon={<Icon name="calendarClock" />}
                aria-label={`Reschedule ${a.id}`}
                title="Reschedule appointment"
                onClick={() => navigate(paths.reschedule(a.id))}
              />
            )}
            {apptNextActions(a).includes('Cancelled') && (
              <Button
                variant="secondary"
                className="icon-only"
                icon={<Icon name="x" />}
                aria-label={`Cancel ${a.id}`}
                title="Cancel appointment"
                onClick={() => setStatus(a, 'Cancelled')}
              />
            )}
          </div>
        )
      },
    },
  ]

  return (
    <ClinicPage
      scope="page-appointments"
      crumbs={[{ label: 'Appointments' }, { label: 'Appointment List' }]}
      title="Appointment Management"
      subtitle="Find any appointment, check its details and update its status."
      actions={
        <>
          <Button variant="secondary" icon={<Icon name="download" />} onClick={exportCsv}>
            Export CSV
          </Button>
          <LinkButton variant="secondary" to={paths.schedule} icon={<Icon name="calendar" />}>
            Calendar View
          </LinkButton>
          <LinkButton to={paths.book} icon={<Icon name="calendarPlus" />}>
            Book Appointment
          </LinkButton>
        </>
      }
    >
      <section className="kpi-grid">
        <KpiCard
          cls="blue"
          icon="calendar"
          label="Today's Appointments"
          value={todays.length}
          note={`${toCome} still to come`}
        />
        <KpiCard cls="green" icon="clock" label="Upcoming (7 days)" value={next7} note="Scheduled and not yet seen" />
        <KpiCard cls="violet" icon="users" label="Checked In" value={checkedIn} note="Waiting to see a doctor" />
        <KpiCard cls="amber" icon="alert" label="Missed Rate" value={`${rate}%`} note="Missed visits · last 30 days" />
      </section>

      <section className="card list-card">
        <div className="status-tabs" role="tablist" aria-label="Filter by status">
          {['All', ...APPOINTMENT_STATUSES].map((s) => (
            <button
              type="button"
              key={s}
              role="tab"
              className={`status-tab ${s === status ? 'active' : ''}`}
              aria-selected={s === status}
              onClick={() => resetPage(setStatusFilter)(s)}
            >
              {s}
              <span className="cnt">{s === 'All' ? base.length : base.filter((a) => a.status === s).length}</span>
            </button>
          ))}
        </div>

        <div className="toolbar">
          <SearchBar
            className="toolbar-search"
            label="Search appointments"
            placeholder="Patient, phone or appointment ID..."
            value={q}
            onChange={resetPage(setQ)}
          />
          <Select
            aria-label="Date range"
            value={range}
            onChange={changeRange}
            options={[
              { value: 'today', label: 'Today' },
              { value: 'week', label: 'This week' },
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'past', label: 'Past' },
              { value: 'all', label: 'All dates' },
              { value: 'date', label: 'Pick a date…' },
            ]}
          />
          {range === 'date' && (
            <DatePicker aria-label="Date" value={date} onChange={(value) => resetPage(setDate)(value || todayISO())} />
          )}
          <Select
            aria-label="Filter by doctor"
            placeholder="All doctors"
            value={doctorId}
            onChange={resetPage(setDoctorId)}
            options={[...doctors]
              .sort((a, b) => a.fullName.localeCompare(b.fullName))
              .map((d) => ({ value: d.id, label: `${d.title} ${d.fullName}` }))}
          />
          <Select
            aria-label="Sort appointments"
            className="toolbar-sort"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'date-asc', label: 'Date (earliest first)' },
              { value: 'date-desc', label: 'Date (latest first)' },
              { value: 'patient-asc', label: 'Patient (A–Z)' },
              { value: 'doctor-asc', label: 'Doctor (A–Z)' },
            ]}
          />
        </div>

        <Table
          columns={columns}
          data={rows}
          onRowClick={(a) => setOpenId(a.id)}
          emptyVariant="no-results"
          emptyTitle="No appointments found"
          emptyDescription="Try another date range, status or search."
        />
        {list.length > 0 && (
          <Pagination
            className="mt-4"
            currentPage={current}
            totalPages={pages}
            totalItems={list.length}
            itemsPerPage={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </section>

      {openAppt && (
        <AppointmentModal
          appt={openAppt}
          doctors={doctors}
          detailsPath={paths.details(openAppt.id)}
          onClose={() => setOpenId(null)}
          onSetStatus={setStatus}
        />
      )}
      {cancelModal}
    </ClinicPage>
  )
}
