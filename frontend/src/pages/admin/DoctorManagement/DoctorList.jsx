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

const PAGE_SIZE = 6
const fullName = (d) => `${d.title} ${d.fullName}`
const lkr = (n) => `LKR ${Number(n).toLocaleString('en-LK')}`
const editLink = (id) => `/admin/staff/${encodeURIComponent(id)}/edit`

function Avatar({ doctor, large = false }) {
  return (
    <div
      className={`grid place-items-center overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold shrink-0 ${large ? 'size-18 text-[24px]' : 'size-9 text-[13px]'}`}
    >
      {doctor.photo ? <img src={doctor.photo} alt="" className="size-full object-cover" /> : initials(doctor.fullName)}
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
        <div className="flex items-center gap-2.5 min-w-[175px]">
          <Avatar doctor={d} />
          <div className="min-w-0">
            <div className="font-semibold text-[14px]">{fullName(d)}</div>
            <div className="mt-0.5 text-[12px] text-muted">{d.id}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'specialization',
      label: 'SPECIALIZATION',
      render: (d) => (
        <span className="inline-block px-2.5 py-1 rounded-full bg-[#EFF6FF] text-primary text-[12px] font-semibold whitespace-nowrap">
          {d.specialization}
        </span>
      ),
    },
    {
      key: 'contact',
      label: 'CONTACT',
      render: (d) => (
        <div className="text-[13px] leading-[1.5] whitespace-nowrap max-w-[190px]">
          {d.phone}
          <div className="overflow-hidden text-muted text-ellipsis">{d.email}</div>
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
          {currentLeave(d.id) && d.status === 'Active' && (
            <div className="mt-0.5 text-[12px] text-muted">On leave today</div>
          )}
        </>
      ),
    },
    {
      key: 'actions',
      label: 'ACTIONS',
      align: 'right',
      render: (d) => (
        // stopPropagation: these buttons must not also open the profile
        <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <ActionButton action="view" label={`View ${fullName(d)}`} onClick={() => openProfile(d.id)} />
          <ActionButton action="edit" label={`Edit ${fullName(d)}`} onClick={() => navigate(editLink(d.id))} />
          <ActionButton action="delete" label={`Delete ${fullName(d)}`} onClick={() => setDeleteId(d.id)} />
        </div>
      ),
    },
  ]

  return (
    <ClinicPage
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

      <section className="grid grid-cols-4 gap-4 mb-5 max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1 max-[1200px]:grid-cols-2">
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

      <section className="p-5 border border-divider bg-white rounded-[10px] max-[640px]:p-3.5">
        <div className="flex flex-wrap gap-3 mb-4">
          <SearchBar
            className="flex-[1_1_240px]! w-auto! max-[640px]:ml-0! max-[640px]:flex-[1_1_100%]!"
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
            className="max-[640px]:ml-0 max-[640px]:flex-[1_1_100%]"
          />
          <Select
            aria-label="Filter by status"
            placeholder="All statuses"
            value={status}
            onChange={filterChange(setStatus)}
            options={['Active', 'On Leave', 'Inactive']}
            className="max-[640px]:ml-0 max-[640px]:flex-[1_1_100%]"
          />
          <Select
            aria-label="Sort doctors"
            className="ml-auto max-[640px]:ml-0 max-[640px]:flex-[1_1_100%]"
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
          className="[&_td]:px-[11px] [&_td]:tabular-nums [&_th]:px-[11px]"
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
    <div className={full ? 'col-span-2' : ''}>
      <div className="text-[12px] text-muted">{label}</div>
      <div className="mt-0.5 font-medium wrap-break-word">{value || '—'}</div>
    </div>
  )
}

function ProfileDrawer({ doctor: d, schedule: sch, onLeaveToday, onClose, onDelete }) {
  const today = todayISO()
  const todayKey = dayKey(today)
  const upcoming = sch.leaves.filter((l) => l.to >= today).sort((a, b) => a.from.localeCompare(b.from))

  return (
    <>
      <div className="fixed inset-0 bg-[rgba(15,23,42,0.4)] z-50" onClick={onClose} />
      <aside
        className="fixed flex flex-col top-0 right-0 bottom-0 w-120 max-w-full bg-white z-51 shadow-[-12px_0_40px_rgba(15,23,42,0.18)] transition duration-200 starting:translate-x-10 starting:opacity-0"
        role="dialog"
        aria-label="Doctor profile"
      >
        <div className="flex items-center justify-between px-6 py-[18px] border-b border-divider">
          <h2 className="text-[16px] font-semibold">Doctor Profile</h2>
          <Button
            variant="secondary"
            className="size-9! p-0!"
            aria-label="Close profile"
            icon={<Icon name="x" />}
            onClick={onClose}
          />
        </div>
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="flex items-center gap-4 pb-5 border-b border-divider">
            <Avatar doctor={d} large />
            <div className="min-w-0">
              <div className="text-[20px] font-bold">{fullName(d)}</div>
              <div className="mt-0.5 mb-2 text-muted">
                {d.specialization} · {d.id}
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={DOCTOR_BADGE[d.status]} />
                {onLeaveToday && d.status === 'Active' && <StatusBadge status="on-leave" label="On leave today" />}
              </div>
            </div>
          </div>

          {d.bio && (
            <div className="py-5 border-b border-divider last:pb-0 last:border-b-0">
              <div className="mb-3.5 text-[12px] font-semibold tracking-[0.06em] uppercase text-muted">About</div>
              <p className="text-muted leading-[1.6]">{d.bio}</p>
            </div>
          )}

          <div className="py-5 border-b border-divider last:pb-0 last:border-b-0">
            <div className="mb-3.5 text-[12px] font-semibold tracking-[0.06em] uppercase text-muted">Professional</div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-3.5">
              <Info label="Qualifications" value={d.qualification} full />
              <Info label="SLMC Reg. No." value={d.slmcNo} />
              <Info label="Experience" value={`${d.experience} years`} />
              <Info label="Consultation Fee" value={lkr(d.fee)} />
              <Info label="Room" value={d.room} />
            </div>
          </div>

          <div className="py-5 border-b border-divider last:pb-0 last:border-b-0">
            <div className="mb-3.5 text-[12px] font-semibold tracking-[0.06em] uppercase text-muted">
              Contact &amp; Personal
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-3.5">
              <Info label="Phone" value={d.phone} />
              <Info label="Gender" value={d.gender} />
              <Info label="Email" value={d.email} full />
              <Info label="NIC" value={d.nic} />
              <Info label="Address" value={d.address} />
            </div>
          </div>

          <div className="py-5 border-b border-divider last:pb-0 last:border-b-0">
            <div className="mb-3.5 text-[12px] font-semibold tracking-[0.06em] uppercase text-muted">
              Weekly Hours · {sch.slotMinutes}-minute slots
            </div>
            <div className="flex flex-col gap-2">
              {DAYS.map((k) => {
                const w = sch.week[k]
                return (
                  <div key={k} className="flex justify-between text-[13px]">
                    <span className={k === todayKey ? 'font-semibold text-primary' : 'font-medium'}>
                      {DAY_NAMES[k]}
                    </span>
                    {w.on ? (
                      <span>
                        {formatTime(w.start)} – {formatTime(w.end)}
                        {w.breakStart && (
                          <span className="text-muted">
                            {' '}
                            (break {formatTime(w.breakStart)}
                            {w.breakEnd ? `–${formatTime(w.breakEnd)}` : ''})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-muted">Day off</span>
                    )}
                  </div>
                )
              })}
            </div>
            {upcoming.map((l) => (
              <div
                key={l.id}
                className="flex justify-between gap-2.5 px-3 py-2.5 mt-2 rounded-[6px] bg-[#FEF3C7] text-[#92400E] text-[13px]"
              >
                <span>
                  {formatDate(l.from)}
                  {l.to !== l.from ? ` – ${formatDate(l.to)}` : ''}
                </span>
                <span>{l.reason}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2.5 px-6 py-4 border-t border-divider bg-app-background">
          <Button variant="danger" icon={<Icon name="trash" />} onClick={onDelete}>
            Delete
          </Button>
          <span className="flex-1" />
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
    <div className="flex items-center gap-3 p-3 mt-4 border border-divider rounded-[6px] bg-app-background">
      <Avatar doctor={d} />
      <div className="min-w-0">
        <div className="font-semibold text-[14px]">{fullName(d)}</div>
        <div className="text-[12px] text-muted">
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
        <p className="mt-1 text-muted leading-[1.6]">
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
      <p className="mt-1 text-muted leading-[1.6]">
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
        <p className="mt-3 mt-1 text-muted leading-[1.6]">
          Tip: if the doctor is only away for a while,{' '}
          <Link className="text-primary font-semibold hover:underline" to={editLink(d.id)}>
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
