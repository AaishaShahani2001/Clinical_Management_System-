/* Reception / Front Desk — Oshani
   Today's queue with one-click status changes, doctors on duty and a patient lookup.
   The page refreshes itself every 30 seconds (clock, "late" flags, waiting times). */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import AppointmentStatusBadge from '../../components/project-specific/AppointmentStatusBadge.jsx'
import ClinicPage from '../../components/project-specific/ClinicPage.jsx'
import Icon from '../../components/project-specific/Icon.jsx'
import KpiCard from '../../components/project-specific/KpiCard.jsx'
import LinkButton from '../../components/project-specific/LinkButton.jsx'
import { OPEN_STATUSES, apptHistory, previousBeforeCheckIn } from '../../features/other-modules/appointmentStatus.js'
import { invoiceStatus, lkr, paidByInvoice } from '../../features/other-modules/billing.js'
import { CLINIC, defaultSchedule, loadData } from '../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../hooks/useAppointmentPaths.js'
import useAppointmentStatus from '../../hooks/useAppointmentStatus.jsx'
import useAuth from '../../hooks/useAuth.js'
import {
  dayKey,
  formatDate,
  formatPhone,
  formatTime,
  fromMinutes,
  initials,
  nowMin,
  todayISO,
  toMinutes,
} from '../../utils/format.js'
import { sprint2 } from '../../utils/showToast.jsx'
import './FrontDeskPage.css'

const LATE_AFTER = 10 // minutes after the start time
const docName = (d) => (d ? `${d.title} ${d.fullName}` : 'Removed doctor')
const ago = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`)
const checkedInAt = (a) => {
  const h = apptHistory(a).find((x) => x.status === 'Checked In')
  return h ? toMinutes(h.at.split('T')[1]) : null
}
const isLate = (a) => OPEN_STATUSES.includes(a.status) && nowMin() > toMinutes(a.time) + LATE_AFTER

const TABS = [
  { key: 'upcoming', label: 'To Arrive', match: (a) => OPEN_STATUSES.includes(a.status) },
  { key: 'waiting', label: 'Waiting', match: (a) => a.status === 'Checked In' },
  { key: 'done', label: 'Finished', match: (a) => ['Completed', 'No Show', 'Cancelled'].includes(a.status) },
  { key: 'all', label: 'All', match: () => true },
]
const EMPTY = {
  upcoming: ['Everyone has arrived', 'No more patients are expected today.'],
  waiting: ['Nobody is waiting', 'Checked-in patients will show here.'],
  done: ['No finished visits yet', 'Completed, no-show and cancelled visits show here.'],
  all: ['No appointments today', 'Use Book Appointment to add one.'],
}

export default function FrontDeskPage() {
  const { user } = useAuth()
  const paths = useAppointmentPaths()
  const [doctors] = useState(() => loadData('doctors'))
  const [schedules] = useState(() => loadData('schedules'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const [invoices, setInvoices] = useState(() => loadData('invoices'))
  const [payments, setPayments] = useState(() => loadData('payments'))
  const { setStatus, cancelModal } = useAppointmentStatus(appointments, setAppointments)
  const [search, setSearch] = useState('')
  const [doctorFilter, setDoctorFilter] = useState('')
  const [lookup, setLookup] = useState('')
  const [, setTick] = useState(0)

  const t = todayISO()
  const todays = appointments.filter((a) => a.date === t).sort((a, b) => a.time.localeCompare(b.time))

  const queueList = (tabKey) => {
    const tab = TABS.find((x) => x.key === tabKey)
    const q = search.trim().toLowerCase()
    return todays.filter(
      (a) =>
        tab.match(a) &&
        (!doctorFilter || a.doctorId === doctorFilter) &&
        (!q || [a.patientName, a.patientId, a.phone, a.id].some((s) => String(s).toLowerCase().includes(q))),
    )
  }

  // Start on "Waiting" when nobody is left to arrive (or "All" at the end of the day)
  const [tab, setTab] = useState(() => {
    if (queueList('upcoming').length) return 'upcoming'
    return queueList('waiting').length ? 'waiting' : 'all'
  })

  useEffect(() => {
    // Redraw every 30 s (clock, late flags, waiting times)
    const timer = setInterval(() => setTick((n) => n + 1), 30000)
    // Other tabs (e.g. the Appointments page) changed the data
    const onStorage = (e) => {
      if (!e.key || !e.key.startsWith('cc_')) return
      setAppointments(loadData('appointments'))
      setInvoices(loadData('invoices'))
      setPayments(loadData('payments'))
    }
    window.addEventListener('storage', onStorage)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const now = nowMin()
  const paidMap = paidByInvoice(payments)
  const invoiceFor = (a) => invoices.find((i) => i.appointmentId === a.id)
  const docById = (id) => doctors.find((d) => d.id === id)

  /* ---------- Header ---------- */
  const date = new Date()
  const h = date.getHours()
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'

  /* ---------- KPIs ---------- */
  const waiting = todays.filter((a) => a.status === 'Checked In')
  const seen = todays.filter((a) => a.status === 'Completed')
  const toBill = seen.filter((a) => !invoiceFor(a))
  const toCollect = invoices
    .filter((i) => i.date === t && (paidMap[i.id] || 0) < i.total)
    .reduce((s, i) => s + i.total - (paidMap[i.id] || 0), 0)
  const late = todays.filter(isLate).length
  const longest = waiting.reduce((m, a) => Math.max(m, now - (checkedInAt(a) ?? now)), 0)
  const activeCount = todays.filter((a) => a.status !== 'Cancelled').length

  /* ---------- Queue ---------- */
  const list = queueList(tab)
  const filterDoc = docById(doctorFilter)
  const nextId = tab === 'upcoming' ? (list.find((a) => !isLate(a)) || {}).id : null // next patient expected

  const timeNote = (a) => {
    const start = toMinutes(a.time)
    if (a.status === 'Checked In') {
      const at = checkedInAt(a)
      return <span className="wait">{at !== null ? `Waiting ${ago(Math.max(0, now - at))}` : 'Waiting'}</span>
    }
    if (OPEN_STATUSES.includes(a.status)) {
      if (now > start + LATE_AFTER) return <span className="late">{ago(now - start)} late</span>
      if (start - now <= 30 && start >= now) return <span className="soon">in {start - now} min</span>
      if (start < now) return <span className="soon">now</span>
    }
    return <span>{a.duration || 15} min</span>
  }

  const act = (a, status) => {
    setStatus(a, status)
    if (status === 'Checked In') setTab('waiting') // follow the patient to the tab they moved to
  }

  const actionsFor = (a) => {
    const btn = (status, label, variant, ic) => (
      <Button
        key={status}
        variant={variant}
        className="compact"
        icon={ic ? <Icon name={ic} /> : undefined}
        onClick={() => act(a, status)}
      >
        {label}
      </Button>
    )
    if (OPEN_STATUSES.includes(a.status)) {
      return (
        <>
          {a.status === 'Scheduled' && btn('Confirmed', 'Confirm', 'secondary', 'check')}
          {btn('Checked In', 'Check In', 'primary', 'check')}
          {isLate(a) && btn('No Show', 'No Show', 'secondary', '')}
          <Button
            variant="secondary"
            className="icon-only compact"
            icon={<Icon name="x" />}
            aria-label={`Cancel ${a.id}`}
            title="Cancel appointment"
            onClick={() => act(a, 'Cancelled')}
          />
        </>
      )
    }
    if (a.status === 'Checked In') {
      return (
        <>
          {btn(previousBeforeCheckIn(a), 'Undo', 'secondary', 'rotate')}
          {btn('Completed', 'Complete', 'success', 'checkCircle')}
        </>
      )
    }
    if (a.status === 'Completed') {
      const inv = invoiceFor(a)
      if (!inv)
        return (
          <Button className="compact" icon={<Icon name="fileText" />} onClick={sprint2}>
            Bill
          </Button>
        )
      const paid = paidMap[inv.id] || 0
      return invoiceStatus(inv, paid) === 'Paid' ? (
        <button type="button" className="inv-ok" onClick={sprint2}>
          ✓ Paid · {inv.id}
        </button>
      ) : (
        <Button variant="secondary" className="compact" icon={<Icon name="receipt" />} onClick={sprint2}>
          Collect {lkr(inv.total - paid, true)}
        </Button>
      )
    }
    return null
  }

  /* ---------- Doctors today ---------- */
  const doctorRows = doctors
    .filter((d) => d.status !== 'Inactive')
    .map((d) => {
      const sch = schedules[d.id] || defaultSchedule()
      const leave = sch.leaves.find((l) => t >= l.from && t <= l.to) || d.status === 'On Leave'
      const day = sch.week[dayKey(t)]
      const mine = todays.filter((a) => a.doctorId === d.id && a.status !== 'Cancelled')
      let st
      if (leave) st = { cls: 'leave', text: 'On leave', order: 3 }
      else if (!day || !day.on) st = { cls: 'done', text: 'Not working today', order: 4 }
      else if (now < toMinutes(day.start)) st = { cls: 'later', text: `From ${formatTime(day.start)}`, order: 1 }
      else if (now >= toMinutes(day.end)) st = { cls: 'done', text: `Finished at ${formatTime(day.end)}`, order: 2 }
      else if (day.breakStart && now >= toMinutes(day.breakStart) && now < toMinutes(day.breakEnd))
        st = { cls: 'later', text: `On break till ${formatTime(day.breakEnd)}`, order: 0 }
      else st = { cls: 'in', text: `In clinic till ${formatTime(day.end)}`, order: 0 }
      return {
        d,
        st,
        total: mine.length,
        waiting: mine.filter((a) => a.status === 'Checked In').length,
        off: st.cls === 'leave' || (st.cls === 'done' && !mine.length),
      }
    })
    .sort((a, b) => a.st.order - b.st.order || b.total - a.total)

  /* ---------- Patient lookup ---------- */
  const lookupResults = (() => {
    const q = lookup.trim().toLowerCase()
    if (q.length < 2) return 'short'
    const digits = q.replace(/\s/g, '')
    const people = new Map()
    ;[...appointments, ...invoices].forEach((x) => {
      if (!x.patientId || x.patientId === 'Walk-in') return
      if (!people.has(x.patientId)) people.set(x.patientId, { id: x.patientId, name: x.patientName, phone: x.phone })
    })
    return [...people.values()]
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          (/\d{3,}/.test(digits) && String(p.phone).includes(digits)),
      )
      .slice(0, 4)
      .map((p) => ({
        ...p,
        next: appointments
          .filter((a) => a.patientId === p.id && a.date >= t && [...OPEN_STATUSES, 'Checked In'].includes(a.status))
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0],
        due: invoices
          .filter((i) => i.patientId === p.id)
          .reduce((s, i) => s + Math.max(0, i.total - (paidMap[i.id] || 0)), 0),
      }))
  })()

  return (
    <ClinicPage
      scope="page-front-desk"
      title={`${greeting}${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
      subtitle={`${date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${CLINIC.branch} · ${CLINIC.unit}`}
      actions={
        <>
          <div className="clock">
            <strong>{formatTime(fromMinutes(now))}</strong>
            <span>Front desk</span>
          </div>
          <LinkButton variant="secondary" to={paths.list} icon={<Icon name="calendar" />}>
            Appointments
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
          value={activeCount}
          note={`${todays.filter((a) => OPEN_STATUSES.includes(a.status)).length} still to arrive${late ? ` · ${late} late` : ''}`}
        />
        <KpiCard
          cls="violet"
          icon="users"
          label="Waiting Now"
          value={waiting.length}
          note={waiting.length ? `Longest wait ${ago(longest)}` : 'Nobody waiting'}
        />
        <KpiCard
          cls="green"
          icon="checkCircle"
          label="Seen Today"
          value={seen.length}
          note={`${todays.filter((a) => a.status === 'No Show').length} no-shows`}
        />
        <KpiCard
          cls="amber"
          icon="receipt"
          label="To Bill / Collect"
          value={toBill.length}
          note={toCollect ? `${lkr(toCollect, true)} unpaid today` : 'All payments collected'}
        />
      </section>

      <div className="fd-layout">
        {/* Today's queue */}
        <section className="card queue-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Today&apos;s Patient Queue</h2>
              <p className="card-sub">
                {activeCount} appointment{activeCount === 1 ? '' : 's'} today · updated {formatTime(fromMinutes(now))}
              </p>
            </div>
            <SearchBar
              className="queue-search"
              label="Find in today's list"
              placeholder="Find in today's list..."
              value={search}
              onChange={setSearch}
            />
          </div>
          <div className="q-tabs" role="tablist">
            {TABS.map((x) => {
              const alert = x.key === 'upcoming' && queueList('upcoming').some(isLate)
              return (
                <button
                  type="button"
                  key={x.key}
                  className={`q-tab ${tab === x.key ? 'active' : ''}`}
                  role="tab"
                  aria-selected={tab === x.key}
                  onClick={() => setTab(x.key)}
                >
                  {x.label} <span className={`cnt ${alert ? 'alert' : ''}`}>{queueList(x.key).length}</span>
                </button>
              )
            })}
          </div>
          {filterDoc && (
            <div className="doc-filter">
              <Icon name="stethoscope" size={16} /> Showing {docName(filterDoc)}&apos;s patients only{' '}
              <button type="button" onClick={() => setDoctorFilter('')}>
                Show all doctors
              </button>
            </div>
          )}
          <ul className="queue">
            {list.length ? (
              list.map((a) => {
                const doc = docById(a.doctorId)
                return (
                  <li key={a.id} className={`q-item ${isLate(a) ? 'late' : ''} ${a.id === nextId ? 'next' : ''}`}>
                    <div className="q-time">
                      <strong>{formatTime(a.time)}</strong>
                      {timeNote(a)}
                    </div>
                    <div className="q-who">
                      <div className="avatar">{initials(a.patientName)}</div>
                      <div className="min-w-0">
                        <div className="q-name">
                          <Link to={paths.details(a.id)}>{a.patientName}</Link>
                        </div>
                        <div className="q-meta">
                          {docName(doc)}
                          {doc && doc.room ? ` · ${doc.room}` : ''} · {a.type}
                        </div>
                        <div className="q-meta">
                          {a.patientId} · {formatPhone(a.phone)}
                        </div>
                      </div>
                    </div>
                    <div className="q-right">
                      <AppointmentStatusBadge status={a.status} />
                      <div className="q-actions">{actionsFor(a)}</div>
                    </div>
                  </li>
                )
              })
            ) : (
              <li className="queue-empty">
                <strong>{EMPTY[tab][0]}</strong>
                {EMPTY[tab][1]}
              </li>
            )}
          </ul>
        </section>

        <aside className="fd-side">
          {/* Patient lookup */}
          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="search" />
              </div>
              <div>
                <h2 className="card-title">Patient Lookup</h2>
                <p className="card-sub">Name, phone or patient ID</p>
              </div>
            </div>
            <div className="card-body lookup-body">
              <SearchBar
                label="Look up a patient"
                placeholder="e.g. 0771234567 or Kamal"
                autoComplete="off"
                value={lookup}
                onChange={setLookup}
              />
              <ul className="lookup-results">
                {lookupResults === 'short' && <li className="lu-empty">Type at least 2 characters.</li>}
                {Array.isArray(lookupResults) && !lookupResults.length && (
                  <li className="lu-empty">No patient found.</li>
                )}
                {Array.isArray(lookupResults) &&
                  lookupResults.map((p) => (
                    <li key={p.id}>
                      <div className="lu-name">{p.name}</div>
                      <div className="lu-sub">
                        {p.id} · {formatPhone(p.phone)}
                      </div>
                      <div className="lu-line">
                        <span>
                          {p.next
                            ? `Next: ${p.next.date === t ? 'Today' : formatDate(p.next.date)}, ${formatTime(p.next.time)}`
                            : 'No upcoming visit'}
                        </span>
                        {p.next && <Link to={paths.details(p.next.id)}>Open</Link>}
                      </div>
                      <div className="lu-line">
                        <span className={p.due ? 'lu-due' : ''}>
                          {p.due ? `${lkr(p.due, true)} outstanding` : 'No balance due'}
                        </span>
                        <button type="button" onClick={sprint2}>
                          Bills
                        </button>
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          </section>

          {/* Doctors today */}
          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="stethoscope" />
              </div>
              <div>
                <h2 className="card-title">Doctors Today</h2>
                <p className="card-sub">Click a doctor to filter the queue</p>
              </div>
            </div>
            <ul className="doctors">
              {doctorRows.map(({ d, st, total, waiting: w, off }) => (
                <li
                  key={d.id}
                  className={`${doctorFilter === d.id ? 'active' : ''} ${off ? 'off' : ''}`}
                  title={off ? '' : "Show only this doctor's patients"}
                  onClick={() => {
                    if (!off) setDoctorFilter(doctorFilter === d.id ? '' : d.id)
                  }}
                >
                  <div className="avatar">{d.photo ? <img src={d.photo} alt="" /> : initials(d.fullName)}</div>
                  <div className="d-main">
                    <div className="d-name">{docName(d)}</div>
                    <div className="d-sub">
                      {d.specialization}
                      {d.room ? ` · ${d.room}` : ''}
                    </div>
                    <span className={`d-state ${st.cls}`}>{st.text}</span>
                  </div>
                  <div className="d-count">
                    <strong>{total}</strong>
                    {w ? `${w} waiting` : 'patients'}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {cancelModal}
    </ClinicPage>
  )
}
