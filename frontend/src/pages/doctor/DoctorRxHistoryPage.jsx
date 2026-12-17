import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import { ConfirmationDialog } from '../../components/common/Overlays.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import Table from '../../components/common/Table.jsx'
import { formatDisplayDate, getStatusBadgeProps } from '../../features/clinical/clinicalFormatters.js'
import { PRESCRIPTION_STATUSES } from '../../features/clinical/mockClinicalData.js'
import useClinical from '../../features/clinical/useClinical.js'

const PAGE_SIZE = 5

export default function DoctorRxHistoryPage() {
  const navigate = useNavigate()
  const { prescriptions, loading, removePrescription } = useClinical()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const dateOptions = useMemo(() => {
    const unique = [...new Set(prescriptions.map((rx) => rx.date))].sort().reverse()
    return unique.map((d) => ({ value: d, label: formatDisplayDate(d) }))
  }, [prescriptions])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return prescriptions.filter((rx) => {
      const medsText = rx.medicines.map((m) => `${m.name} ${m.dosage}`).join(' ').toLowerCase()
      const matchesQuery =
        !term ||
        [rx.id, rx.patientName, rx.diagnosis].some((v) => String(v).toLowerCase().includes(term)) ||
        medsText.includes(term)
      const matchesStatus = !statusFilter || rx.status === statusFilter
      const matchesDate = !dateFilter || rx.date === dateFilter
      return matchesQuery && matchesStatus && matchesDate
    })
  }, [prescriptions, query, statusFilter, dateFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  async function confirmDelete() {
    if (!deleteTarget) return
    await removePrescription(deleteTarget.id)
    setDeleteTarget(null)
  }

  const columns = [
    {
      key: 'id',
      label: 'Rx ID',
      render: (rx) => <span className="font-semibold text-body-text">{rx.id}</span>,
    },
    {
      key: 'date',
      label: 'Date',
      render: (rx) => (
        <span className="whitespace-nowrap text-muted">{formatDisplayDate(rx.date)}</span>
      ),
    },
    {
      key: 'patientName',
      label: 'Patient',
      render: (rx) => <span className="font-medium text-body-text">{rx.patientName}</span>,
    },
    {
      key: 'medicines',
      label: 'Medicines',
      render: (rx) => (
        <span className="text-body-text">
          {rx.medicines.map((m) => `${m.name} ${m.dosage}`).join(', ')}
        </span>
      ),
    },
    {
      key: 'diagnosis',
      label: 'Diagnosis',
      render: (rx) => <span className="text-body-text">{rx.diagnosis}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (rx) => {
        const badge = getStatusBadgeProps(rx.status)
        return (
          <StatusBadge
            showDot={false}
            status={badge.status}
            variant={badge.variant}
            label={badge.label}
          />
        )
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (rx) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            aria-label={`Edit prescription ${rx.id}`}
            onClick={() => navigate(`/doctor/prescriptions/${rx.id}`)}
            className="inline-flex size-8 items-center justify-center rounded-[6px] text-primary hover:bg-primary-light"
          >
            <Pencil aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Delete prescription ${rx.id}`}
            onClick={() => setDeleteTarget(rx)}
            className="inline-flex size-8 items-center justify-center rounded-[6px] text-danger hover:bg-danger-light"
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
          <h1 className="text-main-heading font-semibold text-[#0F172A]">Prescription History</h1>
          <p className="mt-1 text-body text-muted">All prescriptions issued</p>
        </div>
        <Button icon={<Plus />} onClick={() => navigate('/doctor/prescriptions')}>
          New Prescription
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
              placeholder="Search prescriptions..."
              label="Search prescription history"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
              placeholder="Status: All"
              options={PRESCRIPTION_STATUSES}
              className="sm:w-44"
            />
            <Select
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(value) => {
                setDateFilter(value)
                setPage(1)
              }}
              placeholder="Date: All"
              options={dateOptions}
              className="sm:w-44"
            />
          </div>
        </div>

        <div className="mt-4">
          <Table
            columns={columns}
            data={pageRows}
            rowKey="id"
            loading={loading}
            onRowClick={(rx) => navigate(`/doctor/prescriptions/${rx.id}`)}
            emptyVariant={query || statusFilter || dateFilter ? 'no-results' : 'no-data'}
            emptyTitle="No prescriptions found"
            emptyDescription="Try adjusting your search or filter criteria."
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
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete prescription"
        message={
          deleteTarget
            ? `Delete prescription ${deleteTarget.id} for ${deleteTarget.patientName}?`
            : ''
        }
        confirmText="Delete"
      />
    </div>
  )
}
