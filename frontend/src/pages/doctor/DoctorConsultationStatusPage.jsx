import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CalendarCheck, CheckCircle2, Clock3, Download, Plus, XCircle } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { formatDisplayDate, getStatusBadgeProps } from '../../features/clinical/clinicalFormatters.js'
import { CONSULTATION_STATUSES } from '../../features/clinical/mockClinicalData.js'
import useClinical from '../../features/clinical/useClinical.js'

const STATUS_PIPELINE = ['Scheduled', 'In progress', 'Notes pending', 'Completed']

function exportConsultationsCsv(rows) {
  const headers = ['ID', 'Patient', 'Date', 'Started', 'Chief Complaint', 'Diagnosis', 'Status']
  const body = rows.map((row) =>
    [row.id, row.patientName, row.date, row.startedAt, row.chiefComplaint, row.diagnosis, row.status]
      .map((val) => `"${String(val ?? '').replaceAll('"', '""')}"`)
      .join(','),
  )
  const blob = new Blob([[headers.join(','), ...body].join('\n')], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'consultations.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export default function DoctorConsultationStatusPage() {
  const navigate = useNavigate()
  const { consultations, changeConsultationStatus } = useClinical()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [rowDraftStatus, setRowDraftStatus] = useState({})
  const [panelStatus, setPanelStatus] = useState('Completed')
  const [feedback, setFeedback] = useState('')

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return consultations.filter((item) => {
      const matchesQuery =
        !term ||
        [item.id, item.patientName, item.diagnosis, item.chiefComplaint].some((v) =>
          String(v).toLowerCase().includes(term),
        )
      const matchesStatus = !statusFilter || item.status === statusFilter
      const matchesDate = !dateFilter || item.date === dateFilter
      return matchesQuery && matchesStatus && matchesDate
    })
  }, [consultations, query, statusFilter, dateFilter])

  const selected =
    consultations.find((item) => item.id === selectedId) ?? filtered[0] ?? consultations[0] ?? null

  const counts = useMemo(() => {
    return {
      scheduled: consultations.filter((c) => c.status === 'Scheduled').length,
      inProgress: consultations.filter((c) => c.status === 'In progress' || c.status === 'Notes pending').length,
      completed: consultations.filter((c) => c.status === 'Completed').length,
      cancelled: consultations.filter((c) => c.status === 'Cancelled').length,
    }
  }, [consultations])

  const dateOptions = useMemo(() => {
    const unique = [...new Set(consultations.map((c) => c.date))].sort().reverse()
    return unique.map((d) => ({ value: d, label: `Date: ${formatDisplayDate(d, false)}` }))
  }, [consultations])

  async function applyStatusUpdate(id, nextStatus) {
    if (!nextStatus) return
    await changeConsultationStatus(id, nextStatus)
    setFeedback(`Consultation ${id} status updated to ${nextStatus}.`)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">
            Consultation Status Management
          </h1>
          <p className="mt-1 text-body text-muted">
            Update and track the status of every consultation
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={<Download />} onClick={() => exportConsultationsCsv(filtered)}>
            Export
          </Button>
          <Button icon={<Plus />} onClick={() => navigate('/doctor/consultations/new')}>
            New Consultation
          </Button>
        </div>
      </div>

      {feedback && (
        <Feedback type="success" message={feedback} onClose={() => setFeedback('')} />
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-center gap-2 text-muted">
            <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-primary-light text-primary">
              <CalendarCheck aria-hidden="true" className="size-4" />
            </span>
            <span className="text-[13px] font-medium">Scheduled</span>
          </div>
          <p className="mt-3 text-[26px] font-bold text-[#0F172A]">{counts.scheduled}</p>
          <p className="mt-0.5 text-[12px] text-muted">Waiting to start</p>
        </article>
        <article className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-center gap-2 text-muted">
            <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-amber-100 text-warning">
              <Clock3 aria-hidden="true" className="size-4" />
            </span>
            <span className="text-[13px] font-medium">In Progress</span>
          </div>
          <p className="mt-3 text-[26px] font-bold text-[#0F172A]">{counts.inProgress}</p>
          <p className="mt-0.5 text-[12px] text-muted">Active or notes pending</p>
        </article>
        <article className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-center gap-2 text-muted">
            <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-green-100 text-success">
              <CheckCircle2 aria-hidden="true" className="size-4" />
            </span>
            <span className="text-[13px] font-medium">Completed</span>
          </div>
          <p className="mt-3 text-[26px] font-bold text-[#0F172A]">{counts.completed}</p>
          <p className="mt-0.5 text-[12px] text-muted">Signed &amp; finalized</p>
        </article>
        <article className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-center gap-2 text-muted">
            <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-danger-light text-danger">
              <XCircle aria-hidden="true" className="size-4" />
            </span>
            <span className="text-[13px] font-medium">Cancelled</span>
          </div>
          <p className="mt-3 text-[26px] font-bold text-[#0F172A]">{counts.cancelled}</p>
          <p className="mt-0.5 text-[12px] text-muted">Rescheduled or closed</p>
        </article>
      </section>

      <section className="rounded-[12px] border border-divider bg-white p-4">
        <p className="text-[13px] font-semibold text-[#0F172A]">Status Flow</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {STATUS_PIPELINE.map((step, index) => {
            const badge = getStatusBadgeProps(step)
            return (
              <div key={step} className="inline-flex items-center gap-2">
                <StatusBadge
                  showDot={false}
                  status={badge.status}
                  variant={badge.variant}
                  label={badge.label}
                />
                {index < STATUS_PIPELINE.length - 1 && (
                  <ArrowRight aria-hidden="true" className="size-3.5 text-muted" />
                )}
              </div>
            )
          })}
          <span className="text-[12px] text-muted">· or</span>
          <StatusBadge showDot={false} status="cancelled" variant="error" label="Cancelled" />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-[12px] border border-divider bg-white p-5 xl:col-span-2">
          <h2 className="text-section-heading font-semibold text-[#0F172A]">Consultations</h2>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="Search consultations..."
                label="Search consultations"
              />
            </div>
            <Select
              aria-label="Filter by consultation status"
              value={statusFilter}
              onChange={setStatusFilter}
              placeholder="Status: All"
              options={CONSULTATION_STATUSES}
              className="sm:w-44"
            />
            <Select
              aria-label="Filter by date"
              value={dateFilter}
              onChange={setDateFilter}
              placeholder="Date: All"
              options={dateOptions}
              className="sm:w-44"
            />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="bg-table-header text-[12px] font-medium text-muted">
                  <th className="rounded-l-[6px] px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Patient</th>
                  <th className="px-3 py-2.5">Started</th>
                  <th className="px-3 py-2.5">Current Status</th>
                  <th className="px-3 py-2.5">Update To</th>
                  <th className="rounded-r-[6px] px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider text-[13px]">
                {filtered.map((item) => {
                  const badge = getStatusBadgeProps(item.status)
                  const targetValue = rowDraftStatus[item.id] ?? 'Completed'
                  const isSelected = selected?.id === item.id
                  return (
                    <tr
                      key={item.id}
                      onClick={() => {
                        setSelectedId(item.id)
                        setPanelStatus(item.status === 'Completed' ? 'Completed' : 'Completed')
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-primary-light/30' : 'hover:bg-app-background'
                      }`}
                    >
                      <td className="px-3 py-3 font-semibold text-primary">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            navigate(`/doctor/consultations/${item.id}`)
                          }}
                          className="hover:underline"
                        >
                          {item.id}
                        </button>
                      </td>
                      <td className="px-3 py-3 font-medium text-body-text">{item.patientName}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-muted">
                        {formatDisplayDate(item.date, false)} · {item.startedAt}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          showDot={false}
                          status={badge.status}
                          variant={badge.variant}
                          label={badge.label}
                        />
                      </td>
                      <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                        <Select
                          aria-label={`Target status for ${item.id}`}
                          value={targetValue}
                          onChange={(value) =>
                            setRowDraftStatus((prev) => ({ ...prev, [item.id]: value }))
                          }
                          options={CONSULTATION_STATUSES}
                          className="!w-36 [&_div]:!h-8 [&_select]:!text-[12px]"
                        />
                      </td>
                      <td className="px-3 py-2 text-right" onClick={(event) => event.stopPropagation()}>
                        <Button
                          className="!h-8 !px-3 !text-[12px]"
                          onClick={() => applyStatusUpdate(item.id, targetValue)}
                        >
                          Update
                        </Button>
                      </td>
                    </tr>
                  )
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-muted">
                      No consultations match your current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-[12px] border border-divider bg-white p-5">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-section-heading font-semibold text-[#0F172A]">
                    Status History – {selected.id}
                  </h2>
                  <p className="text-[12px] text-muted">{selected.patientName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/doctor/consultations/${selected.id}`)}
                  className="text-[12px] font-medium text-primary hover:underline"
                >
                  Open Form
                </button>
              </div>

              <ul className="mt-4 flex flex-col gap-3">
                {(selected.statusHistory || []).map((entry, idx) => (
                  <li key={`${entry.status}-${idx}`} className="border-l-2 border-primary pl-3">
                    <p className="text-[13px] font-semibold text-body-text">{entry.status}</p>
                    <p className="text-[12px] text-muted">
                      {entry.timestamp} · {entry.actor}
                    </p>
                  </li>
                ))}
                {selected.status !== 'Completed' && selected.status !== 'Cancelled' && (
                  <li className="border-l-2 border-warning pl-3">
                    <p className="text-[13px] font-semibold text-body-text">
                      {selected.status === 'In progress' ? 'Notes pending' : 'Completed'}
                    </p>
                    <p className="text-[12px] text-muted">Next step</p>
                  </li>
                )}
              </ul>

              <div className="mt-5 border-t border-divider pt-4">
                <Select
                  label="Update status"
                  value={panelStatus}
                  onChange={setPanelStatus}
                  options={CONSULTATION_STATUSES}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => applyStatusUpdate(selected.id, panelStatus)}
                  >
                    Update Status
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => applyStatusUpdate(selected.id, 'Cancelled')}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <p className="text-body text-muted">Select a consultation to inspect its status history.</p>
          )}
        </section>
      </div>
    </div>
  )
}
