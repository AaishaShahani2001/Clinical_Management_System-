/* Appointments Schedule Overview: day and week calendar — Oshani
   ?view=day|week&date=YYYY-MM-DD */

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import { AppointmentModal } from '../../../components/project-specific/AppointmentActions.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import KpiCard from '../../../components/project-specific/KpiCard.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import { APPT_STATUS } from '../../../features/other-modules/appointmentStatus.js'
import { APPOINTMENT_STATUSES, defaultSchedule, loadData } from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import useAppointmentStatus from '../../../hooks/useAppointmentStatus.jsx'
import {
  DAYS,
  DAY_NAMES,
  addDays,
  dayKey,
  formatTime,
  fromMinutes,
  initials,
  nowMin,
  toISO,
  toMinutes,
  todayISO,
} from '../../../utils/format.js'

const START_H = 7
const END_H = 20
const HOUR_PX = 88 // keep in step with --hour-px in Schedule.css
const HOURS = END_H - START_H
const weekStart = (iso) => addDays(iso, -DAYS.indexOf(dayKey(iso)))
const topPx = (min) => ((min - START_H * 60) / 60) * HOUR_PX

/* Side-by-side lanes for appointments that overlap in one column. */
function layoutLanes(items) {
  items.sort((a, b) => a.s - b.s || b.e - a.e)
  let cluster = []
  let clusterEnd = -1
  const flush = () => {
    const lanes = []
    cluster.forEach((it) => {
      let i = lanes.findIndex((end) => end <= it.s)
      if (i < 0) {
        i = lanes.length
        lanes.push(0)
      }
      lanes[i] = it.e
      it.lane = i
    })
    cluster.forEach((it) => {
      it.lanes = lanes.length
    })
    cluster = []
  }
  items.forEach((it) => {
    if (cluster.length && it.s >= clusterEnd) {
      flush()
      clusterEnd = -1
    }
    cluster.push(it)
    clusterEnd = Math.max(clusterEnd, it.e)
  })
  if (cluster.length) flush()
  return items
}
const toItems = (arr) => arr.map((a) => ({ a, s: toMinutes(a.time), e: toMinutes(a.time) + (a.duration || 15) }))

function Avatar({ d, small = false }) {
  return (
    <div
      className={`grid place-items-center overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold shrink-0 ${small ? 'size-[30px] text-[11px]' : 'size-9 text-[13px]'}`}
    >
      {d?.photo ? <img src={d.photo} alt="" className="size-full object-cover" /> : initials(d ? d.fullName : '?')}
    </div>
  )
}

export default function Schedule() {
  const paths = useAppointmentPaths()
  const [params, setParams] = useSearchParams()
  const [doctors] = useState(() => loadData('doctors'))
  const [schedules] = useState(() => loadData('schedules'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const { setStatus, cancelModal } = useAppointmentStatus(appointments, setAppointments)

  const view = params.get('view') === 'day' ? 'day' : 'week'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : todayISO()
  const [status, setStatusFilter] = useState('All')
  const [q, setQ] = useState('')
  const [hidden, setHidden] = useState(() => new Set()) // doctor IDs that are switched off
  const [miniMonth, setMiniMonth] = useState(date.slice(0, 7))
  const [openId, setOpenId] = useState(null)
  const [scrollKey, setScrollKey] = useState(0) // bump to scroll the calendar to the start of the day
  const [, setTick] = useState(0)
  const scrollRef = useRef(null)

  /* Change view/date (kept in the URL) and scroll to the working day. */
  const go = (nextView, nextDate) => {
    setParams({ view: nextView, date: nextDate }, { replace: true })
    setMiniMonth(nextDate.slice(0, 7))
    setScrollKey((k) => k + 1)
  }

  useEffect(() => {
    // Move the red "now" line every minute
    const timer = setInterval(() => setTick((n) => n + 1), 60000)
    const onStorage = () => setAppointments(loadData('appointments'))
    window.addEventListener('storage', onStorage)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  // Day view of today: start an hour before now. Otherwise start at 8:30 AM.
  useLayoutEffect(() => {
    const box = scrollRef.current
    if (!box) return
    const target =
      view === 'day' && date === todayISO()
        ? Math.min(Math.max((new Date().getHours() - 1) * 60, START_H * 60), (END_H - 5) * 60)
        : 8.5 * 60
    box.scrollTop = Math.max(0, topPx(target))
  }, [scrollKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const today = todayISO()
  const doctorById = (id) => doctors.find((d) => d.id === id)
  const doctorName = (id) => {
    const d = doctorById(id)
    return d ? `${d.title} ${d.fullName}` : 'Removed doctor'
  }
  const rangeDates = view === 'day' ? [date] : DAYS.map((_, i) => addDays(weekStart(date), i))

  /* ---------- Filtering ---------- */
  const inRange = appointments.filter((a) => rangeDates.includes(a.date) && !hidden.has(a.doctorId))
  const ql = q.trim().toLowerCase()
  const visible = inRange.filter(
    (a) =>
      (status === 'All' || a.status === status) &&
      (!ql ||
        a.patientName.toLowerCase().includes(ql) ||
        a.patientId.toLowerCase().includes(ql) ||
        a.id.toLowerCase().includes(ql)),
  )

  /* ---------- KPIs ---------- */
  const c = (...s) => inRange.filter((a) => s.includes(a.status)).length
  const periodLabel = view === 'day' ? (date === today ? 'today' : 'this day') : 'this week'
  const done = c('Completed')
  const closed = done + c('No Show')

  /* ---------- Title ---------- */
  let title
  if (view === 'day') {
    title = new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } else {
    const s = new Date(`${weekStart(date)}T00:00:00`)
    const e = new Date(`${addDays(weekStart(date), 6)}T00:00:00`)
    const sameMonth = s.getMonth() === e.getMonth()
    title = `${s.getDate()}${sameMonth ? '' : ` ${s.toLocaleDateString('en-GB', { month: 'short' })}`} – ${e.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
  }

  /* ---------- Calendar pieces ---------- */
  const block = (it, showDoctor) => {
    const a = it.a
    const st = APPT_STATUS[a.status]
    const height = Math.max(((it.e - it.s) / 60) * HOUR_PX - 2, 18)
    const widthPct = 100 / it.lanes
    const narrow = it.lanes >= 3 && view === 'week'
    const tight = height < 46
    return (
      <button
        type="button"
        key={a.id}
        className={`absolute border-t border-r border-b border-l-3 overflow-hidden z-1 rounded-[6px] text-[11px]! leading-[1.3]! text-left cursor-pointer transition-[box-shadow,transform] duration-150 hover:z-2 hover:shadow-[0_4px_12px_rgba(15,23,42,0.15)] hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-1 ${tight ? (narrow ? 'py-[3px]' : '') : narrow ? 'py-[3px]' : 'py-1'} ${narrow ? 'px-1' : 'px-1.5'} ${tight ? 'flex items-center gap-[5px] whitespace-nowrap' : ''}`}
        style={{
          top: topPx(it.s) + 1,
          height,
          left: `calc(${widthPct * it.lane}% + 3px)`,
          width: `calc(${widthPct}% - 6px)`,
          background: st.bg,
          borderColor: `${st.color}40`,
          borderLeftColor: st.color,
        }}
        title={`${formatTime(a.time)} · ${a.patientName} · ${doctorName(a.doctorId)} · ${a.status}`}
        onClick={() => setOpenId(a.id)}
      >
        <div className={`font-semibold opacity-85 ${narrow ? 'hidden' : ''}`} style={{ color: st.color }}>
          {formatTime(a.time)}
        </div>
        <div className={`truncate font-semibold text-body-text ${tight ? 'min-w-0' : ''}`}>{a.patientName}</div>
        <div className={`truncate text-muted ${tight ? 'hidden' : narrow ? 'hidden' : ''}`}>
          {showDoctor ? doctorName(a.doctorId) : a.type}
        </div>
      </button>
    )
  }

  const nowLine = (iso) => {
    if (iso !== today) return null
    const m = nowMin()
    if (m < START_H * 60 || m > END_H * 60) return null
    return (
      <div
        className="absolute left-0 right-0 h-0.5 bg-danger z-2 pointer-events-none before:absolute before:size-2.5 before:-left-[5px] before:-top-1 before:rounded-full before:bg-danger"
        style={{ top: topPx(m) }}
      />
    )
  }

  /* Shade the hours a doctor is not working (day view). */
  const offHours = (doctorId, iso) => {
    const sch = schedules[doctorId] || defaultSchedule()
    const leave = sch.leaves.find((l) => iso >= l.from && iso <= l.to)
    const full = (
      <div
        className="absolute left-0 right-0 [background:repeating-linear-gradient(135deg,transparent_0_6px,rgba(148,163,184,0.12)_6px_12px)] pointer-events-none"
        style={{ top: 0, height: HOURS * HOUR_PX }}
      />
    )
    if (leave)
      return (
        <>
          {full}
          <div className="absolute px-2 py-1.5 top-2 right-1.5 bottom-auto left-1.5 rounded-[6px] bg-[#FEF3C7] text-[#92400E] text-[11px] font-semibold text-center z-1">
            On leave · {leave.reason}
          </div>
        </>
      )
    const w = sch.week[dayKey(iso)]
    if (!w.on)
      return (
        <>
          {full}
          <div className="absolute px-2 py-1.5 top-2 right-1.5 bottom-auto left-1.5 rounded-[6px] bg-table-header text-muted text-[11px] font-semibold text-center z-1">
            Day off
          </div>
        </>
      )
    const band = (key, from, to) =>
      to > from ? (
        <div
          key={key}
          className="absolute left-0 right-0 [background:repeating-linear-gradient(135deg,transparent_0_6px,rgba(148,163,184,0.12)_6px_12px)] pointer-events-none"
          style={{ top: topPx(from), height: topPx(to) - topPx(from) }}
        />
      ) : null
    return (
      <>
        {band('before', START_H * 60, toMinutes(w.start))}
        {band('after', toMinutes(w.end), END_H * 60)}
        {w.breakStart && w.breakEnd && band('break', toMinutes(w.breakStart), toMinutes(w.breakEnd))}
      </>
    )
  }

  const gutter = (
    <div className="sticky left-0 z-2 bg-white" style={{ gridRow: 2 }}>
      {Array.from({ length: HOURS }, (_, i) => (
        <div key={i} className="relative pr-2.5 h-22 text-[11px] text-muted text-right">
          <span className="relative -top-[7px]">
            {i === 0 ? '' : formatTime(fromMinutes((START_H + i) * 60)).replace(':00', '')}
          </span>
        </div>
      ))}
    </div>
  )

  let grid
  if (view === 'week') {
    grid = (
      <div className="relative grid min-w-full" style={{ gridTemplateColumns: '64px repeat(7, minmax(110px, 1fr))' }}>
        <div className="sticky border-b border-divider top-0 z-4 bg-white left-0" />
        {rangeDates.map((iso) => {
          const n = visible.filter((a) => a.date === iso).length
          const d = new Date(`${iso}T00:00:00`)
          return (
            <div
              key={`h-${iso}`}
              className="sticky px-2 py-2.5 border-b border-l border-divider top-0 z-3 bg-white text-center min-w-0 cursor-pointer hover:bg-app-background"
              title="Open day view"
              onClick={() => go('day', iso)}
            >
              <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                {d.toLocaleDateString('en-GB', { weekday: 'short' })}
              </div>
              <div
                className={`mt-0.5 font-bold ${iso === today ? 'inline-grid place-items-center size-8 text-[15px] rounded-full bg-primary text-white' : 'text-[18px]'}`}
              >
                {d.getDate()}
              </div>
              <div className="mt-0.5 text-[11px] text-muted">
                {n} appt{n === 1 ? '' : 's'}
              </div>
            </div>
          )
        })}
        {gutter}
        {rangeDates.map((iso) => (
          <div
            key={`c-${iso}`}
            className={`relative border-l border-divider min-w-0 [background-image:linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] [background-size:100%_88px,100%_calc(88px_/_2)] [background-position:0_0,0_calc(88px_/_2)] ${iso === today ? 'bg-[#F8FBFF]' : ''}`}
            style={{ gridRow: 2, height: HOURS * HOUR_PX }}
          >
            {layoutLanes(toItems(visible.filter((a) => a.date === iso))).map((it) => block(it, true))}
            {nowLine(iso)}
          </div>
        ))}
      </div>
    )
  } else {
    // Day view: one column per doctor who is shown
    const cols = doctors.filter(
      (d) => !hidden.has(d.id) && (d.status !== 'Inactive' || visible.some((a) => a.doctorId === d.id)),
    )
    grid = !cols.length ? (
      <div className="relative grid min-w-full" style={{ gridTemplateColumns: '1fr' }}>
        <div className="px-5 py-15 col-span-full text-center text-muted">
          No doctors selected. Turn on a doctor in the list on the right.
        </div>
      </div>
    ) : (
      <div
        className="relative grid min-w-full"
        style={{ gridTemplateColumns: `64px repeat(${cols.length}, minmax(150px, 1fr))` }}
      >
        <div className="sticky border-b border-divider top-0 z-4 bg-white left-0" />
        {cols.map((d) => {
          const n = visible.filter((a) => a.doctorId === d.id).length
          return (
            <div
              key={`h-${d.id}`}
              className="sticky px-2 py-2.5 border-b border-l border-divider top-0 z-3 bg-white text-center min-w-0"
            >
              <div className="flex items-center justify-center gap-2 text-left">
                <Avatar d={d} small />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[12px]">
                    {d.title} {d.fullName}
                  </div>
                  <div className="text-[11px] text-muted">
                    {n} appt{n === 1 ? '' : 's'} · {d.specialization}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
        {gutter}
        {cols.map((d) => (
          <div
            key={`c-${d.id}`}
            className={`relative border-l border-divider min-w-0 [background-image:linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] [background-size:100%_88px,100%_calc(88px_/_2)] [background-position:0_0,0_calc(88px_/_2)] ${date === today ? 'bg-[#F8FBFF]' : ''}`}
            style={{ gridRow: 2, height: HOURS * HOUR_PX }}
          >
            {offHours(d.id, date)}
            {layoutLanes(toItems(visible.filter((a) => a.doctorId === d.id))).map((it) => block(it, false))}
            {nowLine(date)}
          </div>
        ))}
      </div>
    )
  }

  /* ---------- Mini calendar ---------- */
  const [my, mm] = miniMonth.split('-').map(Number)
  const firstOfMonth = toISO(new Date(my, mm - 1, 1))
  const miniStart = addDays(firstOfMonth, -DAYS.indexOf(dayKey(firstOfMonth)))
  const busy = new Set(appointments.filter((a) => a.status !== 'Cancelled').map((a) => a.date))
  const shiftMonth = (n) => {
    const d = new Date(my, mm - 1 + n, 1)
    setMiniMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  /* ---------- Doctor legend ---------- */
  const allInRange = appointments.filter((a) => rangeDates.includes(a.date))
  const toggleDoctor = (id, on) =>
    setHidden((h) => {
      const n = new Set(h)
      if (on) n.delete(id)
      else n.add(id)
      return n
    })
  const toggleAll = () => setHidden((h) => (h.size ? new Set() : new Set(doctors.map((d) => d.id))))

  const openAppt = appointments.find((a) => a.id === openId)

  return (
    <ClinicPage
      crumbs={[{ label: 'Appointments', to: paths.list }, { label: 'Schedule Overview' }]}
      title="Appointments Schedule Overview"
      subtitle="See every doctor's appointments by day or week, and update their status."
      actions={
        <>
          <LinkButton variant="secondary" icon={<Icon name="list" />} to={paths.list}>
            List View
          </LinkButton>
          <LinkButton icon={<Icon name="calendarPlus" />} to={`${paths.book}?date=${date}`}>
            Book Appointment
          </LinkButton>
        </>
      }
    >
      {/* KPI cards */}
      <section className="grid grid-cols-4 gap-4 mb-5 max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1">
        <KpiCard
          cls="blue"
          icon="calendar"
          label="Total Appointments"
          value={inRange.length}
          note={`Booked for ${periodLabel}`}
        />
        <KpiCard
          cls="violet"
          icon="clock"
          label="Upcoming"
          value={c('Scheduled', 'Confirmed', 'Checked In')}
          note={`${c('Confirmed')} confirmed · ${c('Checked In')} checked in`}
        />
        <KpiCard
          cls="green"
          icon="checkCircle"
          label="Completed"
          value={done}
          note={closed ? `${Math.round((done / closed) * 100)}% attendance` : 'No visits finished yet'}
        />
        <KpiCard
          cls="slate"
          icon="x"
          label="Cancelled / No Show"
          value={c('Cancelled', 'No Show')}
          note={`${c('Cancelled')} cancelled · ${c('No Show')} no-show`}
        />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_290px] items-start gap-6 max-[1350px]:grid-cols-1">
        {/* Calendar */}
        <section className="border border-divider bg-white rounded-[10px]">
          <div className="flex flex-wrap items-center justify-between gap-3 px-[18px] py-3.5 border-b border-divider">
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                className="size-9! p-0!"
                icon={<Icon name="chevronLeft" />}
                aria-label="Previous"
                title="Previous"
                onClick={() => go(view, addDays(date, view === 'day' ? -1 : -7))}
              />
              <Button
                variant="secondary"
                className="px-2.5! py-0! h-8! text-[13px]!"
                onClick={() => go(view, todayISO())}
              >
                Today
              </Button>
              <Button
                variant="secondary"
                className="size-9! p-0!"
                icon={<Icon name="chevronRight" />}
                aria-label="Next"
                title="Next"
                onClick={() => go(view, addDays(date, view === 'day' ? 1 : 7))}
              />
              <h2 className="ml-2 text-[16px] font-bold whitespace-nowrap">{title}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <SearchBar
                label="Search patient"
                className="flex-[0_1_200px]! w-auto! max-[640px]:flex-[1_1_100%]!"
                placeholder="Search patient..."
                value={q}
                onChange={(value) => setQ(value)}
              />
              <Select
                aria-label="Filter by status"
                value={status}
                onChange={(value) => setStatusFilter(value)}
                options={[
                  {
                    value: 'All',
                    label: 'All statuses',
                  },
                  ...APPOINTMENT_STATUSES,
                ]}
              />
              <div className="flex p-[3px] rounded-[6px] bg-table-header" role="tablist" aria-label="Calendar view">
                {['day', 'week'].map((v) => (
                  <button
                    type="button"
                    key={v}
                    role="tab"
                    className={`px-3.5 h-[30px] rounded-[6px] font-semibold! text-[13px]! cursor-pointer ${view === v ? 'bg-white text-body-text shadow-none' : 'text-muted'}`}
                    aria-selected={view === v}
                    onClick={() => go(v, date)}
                  >
                    {v === 'day' ? 'Day' : 'Week'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-auto max-h-160" ref={scrollRef}>
            {grid}
          </div>
        </section>

        {/* Right column */}
        <aside className="sticky flex flex-col gap-5 top-7 max-[1350px]:static max-[1350px]:grid max-[1350px]:grid-cols-3 max-[1000px]:grid-cols-1">
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="p-5 max-[640px]:p-3.5">
              <div className="flex items-center justify-between mb-3">
                <Button
                  variant="secondary"
                  className="size-9! p-0!"
                  icon={<Icon name="chevronLeft" />}
                  aria-label="Previous month"
                  title="Previous month"
                  onClick={() => shiftMonth(-1)}
                />
                <span className="font-semibold">
                  {new Date(my, mm - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                </span>
                <Button
                  variant="secondary"
                  className="size-9! p-0!"
                  icon={<Icon name="chevronRight" />}
                  aria-label="Next month"
                  title="Next month"
                  onClick={() => shiftMonth(1)}
                />
              </div>
              <div className="grid grid-cols-7 gap-0.5 text-center">
                {DAYS.map((k) => (
                  <div key={k} className="py-1 text-[11px] font-semibold text-muted">
                    {DAY_NAMES[k][0]}
                  </div>
                ))}
                {Array.from({ length: 42 }, (_, i) => {
                  const iso = addDays(miniStart, i)
                  return (
                    <button
                      type="button"
                      key={iso}
                      className={`relative h-8 rounded-[6px] text-[12px]! cursor-pointer ${iso === date ? 'bg-primary' : rangeDates.includes(iso) ? 'bg-[#EFF6FF]' : 'hover:bg-app-background'} ${iso.slice(0, 7) !== miniMonth ? (iso === date ? 'text-white' : iso === today ? 'text-primary' : 'text-muted') : iso === date ? 'text-white' : iso === today ? 'text-primary' : 'text-body-text'} ${iso === date ? 'font-semibold!' : iso === today ? 'font-bold!' : ''} ${busy.has(iso) ? 'after:absolute after:size-1 after:-ml-0.5 after:bottom-1 after:left-1/2 after:rounded-full after:bg-current after:opacity-60' : ''}`}
                      onClick={() => go(view, iso)}
                    >
                      {Number(iso.slice(8))}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="flex-1 max-[640px]:basis-50">
                <h2 className="text-[16px] leading-6 font-medium">Doctors</h2>
                <p className="text-[12px] text-muted">Show or hide a doctor&apos;s appointments</p>
              </div>
              <Button variant="secondary" className="px-2.5! py-0! h-8! text-[13px]!" onClick={toggleAll}>
                {hidden.size ? 'Show all' : 'Hide all'}
              </Button>
            </div>
            <div className="p-2 max-h-75 overflow-y-auto">
              {doctors.map((d) => {
                const on = !hidden.has(d.id)
                return (
                  <label
                    key={d.id}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] cursor-pointer hover:bg-app-background ${on ? '' : 'opacity-50'}`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={(e) => toggleDoctor(d.id, e.target.checked)}
                      className="size-4 shrink-0"
                    />
                    <Avatar d={d} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[13px]">
                        {d.title} {d.fullName}
                      </div>
                      <div className="text-[11px] text-muted">
                        {d.specialization}
                        {d.status !== 'Active' ? ` · ${d.status}` : ''}
                      </div>
                    </div>
                    <span className="px-2 py-px ml-auto text-[12px] font-semibold text-muted bg-table-header rounded-full">
                      {allInRange.filter((a) => a.doctorId === d.id).length}
                    </span>
                  </label>
                )
              })}
            </div>
          </section>

          <section className="border border-divider bg-white rounded-[10px]">
            <div className="grid grid-cols-2 gap-2.5 p-5 text-[12px] text-muted max-[640px]:p-3.5">
              {APPOINTMENT_STATUSES.map((s) => (
                <span key={s} className="flex items-center gap-2">
                  <i style={{ background: APPT_STATUS[s].color }} className="size-2.5 rounded-[3px]" />
                  {s}
                </span>
              ))}
            </div>
          </section>
        </aside>
      </div>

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
