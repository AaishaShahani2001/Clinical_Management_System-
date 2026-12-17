/* Doctor Management (view and delete) — Oshani
   /admin/staff?view=DOC-0001       opens that doctor's profile
   /admin/staff?highlight=DOC-0001  marks that row (used after saving the doctor form) */

import { useEffect, useMemo, useState } from 'react'
import { Pencil } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import Checkbox from '../../../components/common/Checkbox.jsx'
import Feedback from '../../../components/common/Feedback.jsx'
import { Modal } from '../../../components/common/Overlays.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Table from '../../../components/common/Table.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import DoctorModuleTabs from '../../../components/project-specific/DoctorModuleTabs.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import KpiCard from '../../../components/project-specific/KpiCard.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import { DOCTOR_BADGE, defaultSchedule, loadData, saveData } from '../../../features/other-modules/clinicData.js'
import useEscapeKey from '../../../hooks/useEscapeKey.js'
import { DAYS, DAY_NAMES, dayKey, formatDate, formatTime, initials, todayISO } from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'
import './DoctorList.css'

const PAGE_SIZE = 6
const fullName = (d) => `${d.title} ${d.fullName}`
const lkr = (n) => `LKR ${Number(n).toLocaleString('en-LK')}`
const editLink = (id) => `/admin/staff/${encodeURIComponent(id)}/edit`

function Avatar({ doctor, className = '' }) {
  return (
    <div className={`avatar ${className}`}>
      {doctor.photo ? <img src={doctor.photo} alt="" /> : initials(doctor.fullName)}
    </div>
  )
}

export default function DoctorList() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [doctors, setDoctors] = useState(() => loadData('doctors'))
  const [schedules, setSchedules] = useState(() => loadData('schedules'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const [specs] = useState(() => loadData('specializations'))

  const [q, setQ] = useState('')
  const [spec, setSpec] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('name-asc')
  const [page, setPage] = useState(() => {
    // Open on the page that holds the highlighted doctor
    const index = [...doctors]
      .sort((a, b) => a.fullName.localeCompare(b.fullName))
      .findIndex((d) => d.id === params.get('highlight'))
    return index < 0 ? 1 : Math.floor(index / PAGE_SIZE) + 1
  })
  const [deleteId, setDeleteId] = useState(null)
  const highlightId = params.get('highlight')
  const viewId = params.get('view')

  const today = todayISO()
  const currentLeave = (id) => (schedules[id]?.leaves || []).find((l) => today >= l.from && today <= l.to)

  const closeOverlay = () => {
    setDeleteId(null)
    if (params.has('view') || params.has('highlight')) setParams({}, { replace: true })
  }
  const openProfile = (id) => setParams({ view: id }, { replace: true })

  useEscapeKey(Boolean(viewId || deleteId), closeOverlay)

  /* ---------- Filters ---------- */
  const specNames = useMemo(
    () => [...new Set([...specs.map((s) => s.name), ...doctors.map((d) => d.specialization)])].sort(),
    [specs, doctors],
  )

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase()
    const out = doctors.filter(
      (d) =>
        (!spec || d.specialization === spec) &&
        (!status || d.status === status) &&
        (!ql || [d.fullName, d.id, d.phone, d.email].some((v) => String(v).toLowerCase().includes(ql))),
    )
    const [key, dir] = sort.split('-')
    const sign = dir === 'asc' ? 1 : -1
    return out.sort((a, b) => {
      if (key === 'name') return a.fullName.localeCompare(b.fullName) * sign
      if (key === 'id') return a.id.localeCompare(b.id) * sign
      return (a[key] - b[key]) * sign || a.fullName.localeCompare(b.fullName)
    })
  }, [doctors, q, spec, status, sort])

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const start = (current - 1) * PAGE_SIZE
  const rows = list.slice(start, start + PAGE_SIZE)
  const searching = Boolean(q.trim() || spec || status)

  const filterChange = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  /* ---------- KPIs ---------- */
  const count = (s) => doctors.filter((d) => d.status === s).length
  const specCount = new Set(doctors.map((d) => d.specialization)).size

  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || !e.key.startsWith('cc_')) return
      setDoctors(loadData('doctors'))
      setSchedules(loadData('schedules'))
      setAppointments(loadData('appointments'))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /* ---------- Delete ---------- */
  const upcomingApptsFor = (id) =>
    appointments.filter(
      (a) => a.doctorId === id && a.date >= today && ['Scheduled', 'Confirmed', 'Checked In'].includes(a.status),
    )
  const pastApptsFor = (id) =>
    appointments.filter(
      (a) => a.doctorId === id && !(a.date >= today && ['Scheduled', 'Confirmed', 'Checked In'].includes(a.status)),
    )

  const markInactive = (id) => {
    const d = doctors.find((x) => x.id === id)
    if (!d) return
    const nextDoctors = doctors.map((x) => (x.id === id ? { ...x, status: 'Inactive' } : x))
    saveData('doctors', nextDoctors)
    setDoctors(nextDoctors)
    closeOverlay()
    showToast(`${fullName(d)} was marked as Inactive`)
  }

  const confirmDelete = (id) => {
    const upcoming = upcomingApptsFor(id)
    if (upcoming.length > 0) {
      showToast(
        `Cannot delete — ${upcoming.length} upcoming appointment${upcoming.length === 1 ? '' : 's'} must be rescheduled or cancelled first`,
        'error',
      )
      return
    }
    const d = doctors.find((x) => x.id === id)
    const nextDoctors = doctors.filter((x) => x.id !== id)
    const nextSchedules = { ...schedules }
    delete nextSchedules[id]
    saveData('doctors', nextDoctors)
    saveData('schedules', nextSchedules)
    setDoctors(nextDoctors)
    setSchedules(nextSchedules)
    closeOverlay()
    showToast(`${fullName(d)} was deleted`)
  }

  const viewDoctor = doctors.find((d) => d.id === viewId)
  const deleteDoctor = doctors.find((d) => d.id === deleteId)

  const columns = [
    {
      key: 'doctor',
      label: 'DOCTOR',
      render: (d) => (
        <div className="doc-cell">
          <Avatar doctor={d} />
          <div className="min-w-0">
            <div className="person-name">{fullName(d)}</div>
            <div className="doc-id">{d.id}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'specialization',
      label: 'SPECIALIZATION',
      render: (d) => <span className="spec-pill">{d.specialization}</span>,
    },
    {
      key: 'contact',
      label: 'CONTACT',
      render: (d) => (
        <div className="contact-cell">
          {d.phone}
          <div className="email">{d.email}</div>
        </div>
      ),
    },
    { key: 'experience', label: 'EXPERIENCE', render: (d) => `${d.experience} year${d.experience === 1 ? '' : 's'}` },
    { key: 'fee', label: 'FEE', render: (d) => lkr(d.fee) },
    {
      key: 'status',
      label: 'STATUS',
      render: (d) => (
        <>
          <StatusBadge status={DOCTOR_BADGE[d.status]} />
          {currentLeave(d.id) && d.status === 'Active' && <div className="doc-id">On leave today</div>}
        </>
      ),
    },
    {
      key: 'actions',
      label: 'ACTIONS',
      align: 'right',
      render: (d) => (
        // stopPropagation: these buttons must not also open the profile
        <div className="row-actions" onClick={(e) => e.stopPropagation()}>
          <ActionButton action="view" label={`View ${fullName(d)}`} onClick={() => openProfile(d.id)} />
          <ActionButton action="edit" label={`Edit ${fullName(d)}`} onClick={() => navigate(editLink(d.id))} />
          <ActionButton action="delete" label={`Delete ${fullName(d)}`} onClick={() => setDeleteId(d.id)} />
        </div>
      ),
    },
  ]

  return (
    <ClinicPage
      scope="page-doctors"
      crumbs={[{ label: 'Doctor Management' }, { label: 'Doctors' }]}
      title="Doctor Management"
      subtitle="View doctor profiles, check their details and remove doctors who have left."
      actions={
        <LinkButton to="/admin/staff/new" icon={<Icon name="userPlus" />}>
          Add Doctor
        </LinkButton>
      }
    >
      <DoctorModuleTabs />

      <section className="kpi-grid">
        <KpiCard
          cls="blue"
          icon="stethoscope"
          label="Total Doctors"
          value={doctors.length}
          note={`Across ${specCount} specialization${specCount === 1 ? '' : 's'}`}
        />
        <KpiCard cls="green" icon="checkCircle" label="Active" value={count('Active')} note="Taking appointments" />
        <KpiCard
          cls="amber"
          icon="calendarOff"
          label="On Leave"
          value={count('On Leave')}
          note="Temporarily unavailable"
        />
        <KpiCard cls="slate" icon="users" label="Inactive" value={count('Inactive')} note="No longer practising" />
      </section>

      <section className="card list-card">
        <div className="toolbar">
          <SearchBar
            className="toolbar-search"
            label="Search doctors"
            placeholder="Search name, ID, phone or email..."
            value={q}
            onChange={filterChange(setQ)}
          />
          <Select
            aria-label="Filter by specialization"
            placeholder="All specializations"
            value={spec}
            onChange={filterChange(setSpec)}
            options={specNames}
          />
          <Select
            aria-label="Filter by status"
            placeholder="All statuses"
            value={status}
            onChange={filterChange(setStatus)}
            options={['Active', 'On Leave', 'Inactive']}
          />
          <Select
            aria-label="Sort doctors"
            className="toolbar-sort"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'name-asc', label: 'Name (A–Z)' },
              { value: 'name-desc', label: 'Name (Z–A)' },
              { value: 'experience-desc', label: 'Most experienced' },
              { value: 'fee-asc', label: 'Fee (low to high)' },
              { value: 'fee-desc', label: 'Fee (high to low)' },
              { value: 'id-desc', label: 'Newest first' },
            ]}
          />
        </div>
        <Table
          columns={columns}
          data={rows}
          selectedRowKey={highlightId}
          onRowClick={(d) => openProfile(d.id)}
          emptyVariant={searching ? 'no-results' : 'no-data'}
          emptyTitle={searching ? 'No doctors match your filters' : 'No doctors yet'}
          emptyDescription={
            searching ? 'Try a different search or clear the filters.' : 'Click "Add Doctor" to add the first doctor.'
          }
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

      {viewDoctor && !deleteDoctor && (
        <ProfileDrawer
          doctor={viewDoctor}
          schedule={schedules[viewDoctor.id] || defaultSchedule()}
          onLeaveToday={Boolean(currentLeave(viewDoctor.id))}
          onClose={closeOverlay}
          onDelete={() => setDeleteId(viewDoctor.id)}
        />
      )}
      {deleteDoctor && (
        <DeleteDialog
          doctor={deleteDoctor}
          hasUpcomingLeave={(schedules[deleteDoctor.id]?.leaves || []).some((l) => l.to >= today)}
          upcomingCount={upcomingApptsFor(deleteDoctor.id).length}
          pastCount={pastApptsFor(deleteDoctor.id).length}
          onClose={closeOverlay}
          onMarkInactive={() => markInactive(deleteDoctor.id)}
          onConfirm={() => confirmDelete(deleteDoctor.id)}
        />
      )}
    </ClinicPage>
  )
}

function Info({ label, value, full }) {
  return (
    <div className={full ? 'full' : ''}>
      <div className="info-label">{label}</div>
      <div className="info-value">{value || '—'}</div>
    </div>
  )
}

function ProfileDrawer({ doctor: d, schedule: sch, onLeaveToday, onClose, onDelete }) {
  const today = todayISO()
  const todayKey = dayKey(today)
  const upcoming = sch.leaves.filter((l) => l.to >= today).sort((a, b) => a.from.localeCompare(b.from))

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Doctor profile">
        <div className="drawer-head">
          <h2 className="modal-title">Doctor Profile</h2>
          <Button
            variant="secondary"
            className="icon-only"
            aria-label="Close profile"
            icon={<Icon name="x" />}
            onClick={onClose}
          />
        </div>
        <div className="drawer-body">
          <div className="profile-top">
            <Avatar doctor={d} className="avatar-xxl" />
            <div className="min-w-0">
              <div className="profile-name">{fullName(d)}</div>
              <div className="profile-sub">
                {d.specialization} · {d.id}
              </div>
              <div className="profile-badges">
                <StatusBadge status={DOCTOR_BADGE[d.status]} />
                {onLeaveToday && d.status === 'Active' && <StatusBadge status="on-leave" label="On leave today" />}
              </div>
            </div>
          </div>

          {d.bio && (
            <div className="section">
              <div className="section-title">About</div>
              <p className="bio">{d.bio}</p>
            </div>
          )}

          <div className="section">
            <div className="section-title">Professional</div>
            <div className="info-grid">
              <Info label="Qualifications" value={d.qualification} full />
              <Info label="SLMC Reg. No." value={d.slmcNo} />
              <Info label="Experience" value={`${d.experience} years`} />
              <Info label="Consultation Fee" value={lkr(d.fee)} />
              <Info label="Room" value={d.room} />
            </div>
          </div>

          <div className="section">
            <div className="section-title">Contact &amp; Personal</div>
            <div className="info-grid">
              <Info label="Phone" value={d.phone} />
              <Info label="Gender" value={d.gender} />
              <Info label="Email" value={d.email} full />
              <Info label="NIC" value={d.nic} />
              <Info label="Address" value={d.address} />
            </div>
          </div>

          <div className="section">
            <div className="section-title">Weekly Hours · {sch.slotMinutes}-minute slots</div>
            <div className="hours-list">
              {DAYS.map((k) => {
                const w = sch.week[k]
                return (
                  <div key={k} className={`hours-row ${k === todayKey ? 'today' : ''}`}>
                    <span className="day">{DAY_NAMES[k]}</span>
                    {w.on ? (
                      <span>
                        {formatTime(w.start)} – {formatTime(w.end)}
                        {w.breakStart && (
                          <span className="off">
                            {' '}
                            (break {formatTime(w.breakStart)}
                            {w.breakEnd ? `–${formatTime(w.breakEnd)}` : ''})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="off">Day off</span>
                    )}
                  </div>
                )
              })}
            </div>
            {upcoming.map((l) => (
              <div key={l.id} className="leave-chip">
                <span>
                  {formatDate(l.from)}
                  {l.to !== l.from ? ` – ${formatDate(l.to)}` : ''}
                </span>
                <span>{l.reason}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="drawer-foot">
          <Button variant="danger" icon={<Icon name="trash" />} onClick={onDelete}>
            Delete
          </Button>
          <span className="spacer" />
          <LinkButton
            variant="secondary"
            to={`/admin/staff/availability?doctor=${encodeURIComponent(d.id)}`}
            icon={<Icon name="clock" />}
          >
            Availability
          </LinkButton>
          <LinkButton to={editLink(d.id)} icon={<Pencil aria-hidden="true" />}>
            Edit
          </LinkButton>
        </div>
      </aside>
    </>
  )
}

function DeleteDialog({ doctor: d, hasUpcomingLeave, upcomingCount, pastCount, onClose, onMarkInactive, onConfirm }) {
  const [understood, setUnderstood] = useState(false)

  const person = (note) => (
    <div className="delete-person">
      <Avatar doctor={d} />
      <div className="min-w-0">
        <div className="person-name">{fullName(d)}</div>
        <div className="person-sub">
          {d.specialization} · {note}
        </div>
      </div>
    </div>
  )

  if (upcomingCount > 0) {
    const upcoming = `${upcomingCount} upcoming appointment${upcomingCount === 1 ? '' : 's'}`
    return (
      <Modal
        isOpen
        size="md"
        title={`Cannot delete ${fullName(d)}`}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <LinkButton variant="secondary" to="/admin/appointments">
              View Appointments
            </LinkButton>
            {d.status !== 'Inactive' && <Button onClick={onMarkInactive}>Mark Inactive</Button>}
          </>
        }
      >
        <p className="page-sub">
          This doctor still has <strong>{upcoming}</strong>. Deleting them now would leave those appointments assigned
          to a removed doctor.
        </p>
        {person(upcoming)}
        <Feedback
          className="mt-3"
          type="warning"
          message="Reschedule or cancel their upcoming appointments first, or mark the doctor as Inactive so no new bookings can be made."
        />
      </Modal>
    )
  }

  return (
    <Modal
      isOpen
      size="sm"
      title="Delete this doctor?"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" icon={<Icon name="trash" />} disabled={!understood} onClick={onConfirm}>
            Delete Doctor
          </Button>
        </>
      }
    >
      <p className="page-sub">
        The doctor&apos;s profile and weekly schedule{hasUpcomingLeave ? ' (including planned leave)' : ''} will be
        removed permanently. This cannot be undone.
      </p>
      {person(d.id)}
      {pastCount > 0 && (
        <Feedback
          className="mt-3"
          type="warning"
          message={`${pastCount} past or cancelled appointment record${pastCount === 1 ? '' : 's'} will remain in clinic history.`}
        />
      )}
      {d.status === 'Active' && (
        <p className="page-sub mt-3">
          Tip: if the doctor is only away for a while,{' '}
          <Link className="link" to={editLink(d.id)}>
            mark them On Leave or Inactive
          </Link>{' '}
          instead.
        </p>
      )}
      <Checkbox
        className="mt-4"
        checked={understood}
        onChange={setUnderstood}
        label="I understand this doctor will be deleted permanently"
      />
    </Modal>
  )
}
