import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarPlus, Download, RotateCcw, Shield, UserCheck, UserX, Users } from 'lucide-react'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Table from '../../../components/common/Table.jsx'
import { ConfirmationDialog } from '../../../components/common/Overlays.jsx'
import {
  formatPatientDate,
  patientAge,
  patientInitials,
  patientStatusOptions,
} from './data/mockPatients.js'
import { genderOptions } from '../../receptionist/RegisterPatient/data/registrationOptions.js'
import { fetchPatientPage, updatePatientStatus } from '../../../services/patientService.js'

const PAGE_SIZE_OPTIONS = [6, 10]

function splitPatientId(id) {
  const match = String(id).match(/^(PAT)-(\d{4})-(\d+)$/)
  if (!match) return [id]
  return [`${match[1]}-`, `${match[2]}-`, match[3]]
}

function exportPatients(patients) {
  const headers = ['Patient ID', 'Name', 'Email', 'Phone', 'Gender', 'Date of birth', 'Registration date', 'Status']
  const lines = patients.map((patient) => [
    patient.id,
    patient.name,
    patient.email,
    patient.phone,
    patient.gender,
    patient.dateOfBirth,
    patient.registeredAt,
    patient.status,
  ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
  const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'patients.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function SummaryCard({ label, value, icon: Icon, iconClass, accentClass, children }) {
  return (
    <article className={`rounded-[12px] border border-divider border-t-2 bg-white p-4 ${accentClass}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{label}</p>
        <span className={`inline-flex size-9 items-center justify-center rounded-[10px] ${iconClass}`}>
          <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-3 text-[32px] leading-none font-semibold text-body-text">{value}</p>
      <div className="mt-4">{children}</div>
    </article>
  )
}

function PatientList() {
  const { pathname } = useLocation()
  const canManage = pathname.startsWith('/receptionist')
  const patientListPath = canManage ? '/receptionist/patients' : '/admin/patients'
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [gender, setGender] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [patients, setPatients] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 6, total: 0, totalPages: 1 })
  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0, newThisMonth: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchPatientPage({
      search: query.trim() || undefined,
      gender: gender || undefined,
      status: status || undefined,
      page,
      limit: pageSize,
    }).then((result) => {
      if (cancelled) return
      setPatients(result.records)
      setPagination(result.pagination)
      setSummary(result.summary)
      setError('')
      setLoading(false)
    }).catch((err) => {
      if (cancelled) return
      setPatients([])
      setError(err?.response?.data?.message || 'Unable to load patients.')
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [query, gender, status, page, pageSize, reloadKey])

  const genderFilterOptions = useMemo(
    () => genderOptions.map((value) => ({ value, label: value })),
    [],
  )

  const activeCount = summary.active
  const inactiveCount = summary.inactive
  const newCount = summary.newThisMonth
  const activePercent = summary.total ? Math.round((activeCount / summary.total) * 100) : 0

  const totalPages = pagination.totalPages
  const currentPage = pagination.page
  const pagePatients = patients
  const filtersActive = Boolean(query || gender || status)

  function resetFilters() {
    setQuery('')
    setGender('')
    setStatus('')
    setPage(1)
  }

  const columns = [
    {
      key: 'id',
      label: 'PATIENT ID',
      render: (patient) => (
        <span className="flex flex-col leading-tight">
          {splitPatientId(patient.id).map((part) => (
            <span key={part} className={part === splitPatientId(patient.id).at(-1) ? 'text-body font-semibold text-body-text' : 'text-[11px] font-semibold tracking-[0.04em] text-muted'}>
              {part}
            </span>
          ))}
        </span>
      ),
    },
    {
      key: 'name',
      label: 'PATIENT NAME',
      render: (patient) => (
        <span className="flex items-center gap-2">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
            {patientInitials(patient.name)}
          </span>
          <span className="font-medium text-body-text">{patient.name}</span>
        </span>
      ),
    },
    {
      key: 'email',
      label: 'EMAIL',
      render: (patient) => <span className="text-label text-muted">{patient.email}</span>,
    },
    {
      key: 'phone',
      label: 'PHONE',
      render: (patient) => patient.phone,
    },
    {
      key: 'gender',
      label: 'GENDER',
      render: (patient) => patient.gender,
    },
    {
      key: 'dateOfBirth',
      label: 'AGE',
      render: (patient) => {
        const age = patientAge(patient.dateOfBirth)
        return (
          <span className="block">
            <span className="block text-body text-body-text">{age == null ? '—' : `${age} yrs`}</span>
            <span className="block text-label text-muted">{formatPatientDate(patient.dateOfBirth)}</span>
          </span>
        )
      },
    },
    {
      key: 'registeredAt',
      label: 'REGISTRATION',
      render: (patient) => <span className="whitespace-nowrap">{formatPatientDate(patient.registeredAt)}</span>,
    },
    {
      key: 'status',
      label: 'STATUS',
      render: (patient) => <StatusBadge status={patient.status} />,
    },
    {
      key: 'actions',
      label: 'ACTIONS',
      align: 'right',
      render: (patient) => (
        <span className="inline-flex items-center justify-end gap-1.5" onClick={(event) => event.stopPropagation()}>
          <ActionButton
            action="view"
            label={`View ${patient.name}`}
            onClick={() => navigate(`${patientListPath}/${patient.id}`)}
          />
          {canManage && (
            <ActionButton
              action="edit"
              label={`Edit ${patient.name}`}
              onClick={() => navigate(`${patientListPath}/${patient.id}/edit`)}
            />
          )}
          {canManage && (
            <ActionButton
              action="delete"
              label={`Delete ${patient.name}`}
              onClick={() => setPendingDelete(patient)}
            />
          )}
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
          Patient Management
          <span className="px-1.5">/</span>
          <span className="text-primary">All Patients</span>
        </p>
        <h1 className="mt-2 text-main-heading font-semibold text-body-text">Patient Management</h1>
        <p className="mt-1 max-w-3xl text-body leading-6 text-muted">
          View registered patient records. This directory shows identity and contact details only.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total patients"
          value={summary.total}
          icon={Users}
          iconClass="bg-primary-light text-primary"
          accentClass="border-t-primary"
        >
          <p className="text-label text-muted">Registered in this directory</p>
        </SummaryCard>
        <SummaryCard
          label="Active patients"
          value={activeCount}
          icon={UserCheck}
          iconClass="bg-[#DCFCE7] text-success"
          accentClass="border-t-success"
        >
          <p className="text-label text-success">{activePercent}% of the directory</p>
        </SummaryCard>
        <SummaryCard
          label="Inactive patients"
          value={inactiveCount}
          icon={UserX}
          iconClass="bg-table-header text-body-text"
          accentClass="border-t-[#CBD5E1]"
        >
          <p className="text-label text-muted">Accounts marked inactive</p>
        </SummaryCard>
        <SummaryCard
          label="New patients"
          value={newCount}
          icon={CalendarPlus}
          iconClass="bg-primary-light text-primary"
          accentClass="border-t-primary"
        >
          <p className="text-label text-muted">Registered this month</p>
        </SummaryCard>
      </section>

      <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="min-w-0 flex-1">
            <SearchBar
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
              label="Search patients"
              placeholder="Search by patient name, Patient ID, or email..."
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <Select
              aria-label="Filter by gender"
              value={gender}
              onChange={(value) => {
                setGender(value)
                setPage(1)
              }}
              placeholder="All genders"
              options={genderFilterOptions}
              className="sm:w-40"
            />
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(value) => {
                setStatus(value)
                setPage(1)
              }}
              placeholder="All statuses"
              options={patientStatusOptions}
              className="sm:w-40"
            />
            <Button variant="secondary" icon={<RotateCcw />} onClick={resetFilters}>
              Reset
            </Button>
            <Button variant="secondary" icon={<Download />} onClick={async () => {
              const result = await fetchPatientPage({
                search: query.trim() || undefined,
                gender: gender || undefined,
                status: status || undefined,
                page: 1,
                limit: 100,
              })
              exportPatients(result.records)
            }}>
              Export
            </Button>
          </div>
        </div>

        <div className="mt-4">
          {error ? (
            <p className="rounded-[10px] border border-danger/20 bg-danger-light px-3 py-2 text-label text-danger">{error}</p>
          ) : (
            <Table
              columns={columns}
              data={pagePatients}
              rowKey="id"
              loading={loading}
              onRowClick={(patient) => navigate(`${patientListPath}/${patient.id}`)}
              emptyVariant={filtersActive ? 'no-results' : 'no-data'}
              emptyTitle={filtersActive ? 'No matching patients' : 'No patients yet'}
              emptyDescription={
                filtersActive
                  ? 'Try another name, Patient ID, email, gender, or status.'
                  : 'Registered patients will appear in this directory.'
              }
              emptyAction={filtersActive ? <Button variant="secondary" onClick={resetFilters}>Reset</Button> : null}
            />
          )}
        </div>

        {pagination.total > 0 && (
          <div className="mt-4 flex flex-col gap-3 border-t border-divider pt-4 lg:flex-row lg:items-center lg:justify-between">
            <label className="inline-flex items-center gap-2 text-label text-muted">
              Rows per page
              <select
                value={pageSize}
                aria-label="Rows per page"
                onChange={(event) => {
                  setPageSize(Number(event.target.value))
                  setPage(1)
                }}
                className="h-8 rounded-md border border-divider bg-white px-2 text-body text-body-text"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </label>
            <Pagination
              className="border-t-0 pt-0 sm:w-auto"
              currentPage={currentPage}
              totalPages={totalPages}
                totalItems={pagination.total}
              itemsPerPage={pageSize}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>

      <section className="flex gap-3 rounded-[12px] border border-divider bg-white p-4 sm:p-5">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-primary-light text-primary">
          <Shield aria-hidden="true" className="size-5" strokeWidth={1.8} />
        </span>
        <div>
          <h2 className="text-body font-semibold text-body-text">Patient directory</h2>
          <p className="mt-1 max-w-3xl text-label leading-5 text-muted">
            This list shows registration and contact details. Clinical records, appointments, and prescriptions are not included.
          </p>
        </div>
      </section>

      <ConfirmationDialog
        isOpen={Boolean(pendingDelete)}
        title="Delete patient"
        message={pendingDelete ? `Mark ${pendingDelete.name} as inactive? The patient record stays in the clinic directory.` : ''}
        confirmText="Mark inactive"
        variant="danger"
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          await updatePatientStatus(pendingDelete.id, 'inactive')
          setPendingDelete(null)
          setReloadKey((current) => current + 1)
        }}
      />
    </div>
  )
}

export default PatientList
