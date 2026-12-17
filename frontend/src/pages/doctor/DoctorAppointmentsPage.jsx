import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, Pencil, Trash2 } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import { ConfirmationDialog } from '../../components/common/Overlays.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import Table from '../../components/common/Table.jsx'
import { formatDisplayDate, getStatusBadgeProps } from '../../features/clinical/clinicalFormatters.js'
import { APPOINTMENT_STATUSES } from '../../features/clinical/mockClinicalData.js'
import useClinical from '../../features/clinical/useClinical.js'

const PAGE_SIZE = 7

function exportAppointmentsCsv(rows) {
  const headers = ['ID', 'Patient', 'Patient ID', 'Date', 'Time', 'Type', 'Reason', 'Status']
  const body = rows.map((row) =>
    [row.id, row.patientName, row.patientId, row.date, row.time, row.type, row.reason, row.status]
      .map((val) => `"${String(val ?? '').replaceAll('"', '""')}"`)
      .join(','),
  )
  const blob = new Blob([[headers.join(','), ...body].join('\n')], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'doctor-appointments.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export default function DoctorAppointmentsPage() {
  const navigate = useNavigate()
  const { appointments, loading, updateAppointment } = useClinical()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [page, setPage] = useState(1)
  const [cancelTarget, setCancelTarget] = useState(null)

  const dateOptions = useMemo(() => {
    const unique = [...new Set(appointments.map((apt) => apt.date))].sort().reverse()
    return unique.map((value) => ({ value, label: `Date: ${formatDisplayDate(value)}` }))
  }, [appointments])

  const statusOptions = APPOINTMENT_STATUSES.map((value) => ({
    value,
    label: `Status: ${value}`,
  }))

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return appointments.filter((apt) => {
      const matchesQuery =
        !term ||
        [apt.id, apt.patientName, apt.patientId, apt.reason, apt.type].some((v) =>
          String(v).toLowerCase().includes(term),
        )
      const matchesStatus = !statusFilter || apt.status === statusFilter
      const matchesDate = !dateFilter || apt.date === dateFilter
      return matchesQuery && matchesStatus && matchesDate
    })
  }, [appointments, query, statusFilter, dateFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  async function confirmCancel() {
    if (!cancelTarget) return
    await updateAppointment(cancelTarget.id, { status: 'Cancelled' })
    setCancelTarget(null)
  }

  const columns = [
    {
      key: 'id',
      label: 'ID',
      render: (apt) => <span className="font-semibold text-body-text">{apt.id}</span>,
    },
    {
      key: 'patientName',
      label: 'Patient',
      render: (apt) => <span className="font-medium text-body-text">{apt.patientName}</span>,
    },
    {
      key: 'date',
      label: 'Date & Time',
      render: (apt) => (
        <span className="whitespace-nowrap text-body-text">
          {formatDisplayDate(apt.date, false)} · {apt.time}
        </span>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (apt) => <span className="text-muted">{apt.type}</span>,
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (apt) => <span className="text-body-text">{apt.reason}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (apt) => {
        const badge = getStatusBadgeProps(apt.status)
        return <StatusBadge status={badge.status} variant={badge.variant} label={badge.label} />
      },
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (apt) => (
        <div
          className="inline-flex items-center justify-end gap-1.5"
          onClick={(event) => event.stopPropagation()}
        >
          <Button
            variant={apt.status === 'Checked in' ? 'primary' : 'secondary'}
            className="!h-8 !px-3 !text-[12px]"
            onClick={() => navigate(`/doctor/appointments/${apt.id}`)}
          >
            View
          </Button>
          <button
            type="button"
            aria-label={`Open consultation for ${apt.patientName}`}
            title="Start or open consultation"
            onClick={() =>
              navigate(
                apt.consultationId
                  ? `/doctor/consultations/${apt.consultationId}`
                  : `/doctor/consultations/new?appointmentId=${apt.id}`,
              )
            }
            className="inline-flex size-8 items-center justify-center rounded-[6px] text-primary hover:bg-primary-light"
          >
            <Pencil aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Cancel appointment ${apt.id}`}
            title="Cancel appointment"
            disabled={apt.status === 'Cancelled' || apt.status === 'Completed'}
            onClick={() => setCancelTarget(apt)}
            className="inline-flex size-8 items-center justify-center rounded-[6px] text-danger hover:bg-danger-light disabled:opacity-40"
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">My Appointments</h1>
          <p className="mt-1 text-body text-muted">Appointments assigned to you</p>
        </div>
        <Button variant="secondary" icon={<Download />} onClick={() => exportAppointmentsCsv(filtered)}>
          Export
        </Button>
      </div>

      <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <SearchBar
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
              placeholder="Search patients, records..."
              label="Search assigned appointments"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select
              aria-label="Filter by appointment status"
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
              placeholder="Status: All"
              options={statusOptions}
              className="sm:w-44"
            />
            <Select
              aria-label="Filter by appointment date"
              value={dateFilter}
              onChange={(value) => {
                setDateFilter(value)
                setPage(1)
              }}
              placeholder="Date: All"
              options={dateOptions}
              className="sm:w-48"
            />
          </div>
        </div>

        <div className="mt-4">
          <Table
            columns={columns}
            data={pageRows}
            rowKey="id"
            loading={loading}
            onRowClick={(apt) => navigate(`/doctor/appointments/${apt.id}`)}
            emptyVariant={query || statusFilter || dateFilter ? 'no-results' : 'no-data'}
            emptyTitle="No matching appointments"
            emptyDescription="Try clearing your search or status filter."
            emptyAction={
              query || statusFilter || dateFilter ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('')
                    setStatusFilter('')
                    setDateFilter('')
                    setPage(1)
                  }}
                >
                  Reset filters
                </Button>
              ) : null
            }
          />
        </div>

        {filtered.length > 0 && (
          <Pagination
            className="mt-4"
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filtered.length}
            itemsPerPage={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </section>

      <ConfirmationDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
        title="Cancel appointment"
        message={
          cancelTarget
            ? `Mark appointment ${cancelTarget.id} for ${cancelTarget.patientName} as Cancelled?`
            : ''
        }
        confirmText="Cancel Appointment"
      />
    </div>
  )
}
