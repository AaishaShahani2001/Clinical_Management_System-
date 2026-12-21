import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Download, RefreshCw, Shield, ShieldAlert, X } from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import DateRangePicker from '../../../components/common/DateRangePicker.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Table from '../../../components/common/Table.jsx'
import { userInitials } from '../../../features/user-management/mockUsers.js'
import {
  AUDIT_STATUSES,
  auditStatusOptions,
  formatAuditFullDate,
} from '../../../features/audit-management/data/mockAuditLogs.js'
import { fetchAuditLogs, optionList, rangeToDates } from '../../../services/auditService.js'

const PAGE_SIZE_OPTIONS = [5, 8, 10]

const rangeOptions = [
  { value: '7', label: 'Past 7 days' },
  { value: '30', label: 'Past 30 days' },
  { value: 'all', label: 'All dates' },
  { value: 'custom', label: 'Custom range' },
]

const statusStyle = {
  [AUDIT_STATUSES.SUCCESS]: { label: 'Successful', variant: 'success' },
  [AUDIT_STATUSES.FAILED]: { label: 'Failed', variant: 'error' },
  [AUDIT_STATUSES.WARNING]: { label: 'Warning', variant: 'warning' },
}

const emptyFilters = {
  query: '',
  role: '',
  action: '',
  moduleName: '',
  status: '',
  range: 'all',
  customStart: '',
  customEnd: '',
}

function exportLogs(records) {
  const headers = ['Log ID', 'User', 'Role', 'Action', 'Module', 'Description', 'Date', 'Time', 'IP address', 'Status']
  const lines = records.map((record) => [
    record.id, record.actor, record.role, record.action, record.module, record.description, record.date, record.time, record.ip, record.status,
  ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
  const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'audit-logs.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function AuditLogs() {
  const [draft, setDraft] = useState(emptyFilters)
  const [applied, setApplied] = useState(emptyFilters)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [selectedId, setSelectedId] = useState(null)
  const [records, setRecords] = useState([])
  const [filterOptions, setFilterOptions] = useState({ roles: [], actions: [], modules: [] })
  const [pagination, setPagination] = useState({ page: 1, limit: 5, total: 0, totalPages: 1 })
  const [summary, setSummary] = useState({ total: 0, successful: 0, failed: 0, warning: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchAuditLogs({
      search: applied.query.trim() || undefined,
      role: applied.role || undefined,
      action: applied.action || undefined,
      module: applied.moduleName || undefined,
      status: applied.status || undefined,
      page,
      limit: pageSize,
      ...rangeToDates(applied.range, applied.customStart, applied.customEnd),
    }).then((result) => {
      if (cancelled) return
      setRecords(result.records)
      setFilterOptions(result.filters)
      setPagination(result.pagination)
      setSummary(result.summary)
      setError(result.ok ? '' : result.message)
      setLoading(false)
      if (result.records.length && !result.records.some((record) => record.id === selectedId)) {
        setSelectedId(result.records[0].id)
      }
    })
    return () => {
      cancelled = true
    }
  }, [applied, page, pageSize, reloadKey])

  const roleOptions = useMemo(() => optionList(filterOptions.roles), [filterOptions.roles])
  const actionOptions = useMemo(() => optionList(filterOptions.actions), [filterOptions.actions])
  const moduleOptions = useMemo(() => optionList(filterOptions.modules), [filterOptions.modules])

  const successCount = summary.successful
  const failedCount = summary.failed
  const warningCount = summary.warning
  const totalPages = pagination.totalPages
  const currentPage = pagination.page
  const pageRecords = records
  const selected = selectedId ? records.find((record) => record.id === selectedId) || null : null
  const filtersActive = Boolean(
    applied.query || applied.role || applied.action || applied.moduleName || applied.status || applied.range !== 'all',
  )

  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  function applyFilters() {
    setApplied(draft)
    setPage(1)
  }

  function resetFilters() {
    setDraft(emptyFilters)
    setApplied(emptyFilters)
    setPage(1)
  }

  async function exportCurrentLogs() {
    const result = await fetchAuditLogs({
      search: applied.query.trim() || undefined,
      role: applied.role || undefined,
      action: applied.action || undefined,
      module: applied.moduleName || undefined,
      status: applied.status || undefined,
      page: 1,
      limit: 100,
      ...rangeToDates(applied.range, applied.customStart, applied.customEnd),
    })
    exportLogs(result.records)
  }

  const columns = [
    {
      key: 'id',
      label: 'LOG ID',
      render: (record) => <span className="font-semibold text-body-text">{record.id}</span>,
    },
    {
      key: 'actor',
      label: 'USER',
      render: (record) => (
        <span className="flex items-center gap-2">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
            {userInitials(record.actor)}
          </span>
          <span>
            <span className="block font-medium text-body-text">{record.actor}</span>
            <span className="block text-label text-muted">{record.actorId || 'No directory ID'}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'role',
      label: 'USER ROLE',
      render: (record) => record.role,
    },
    {
      key: 'action',
      label: 'ACTION TYPE',
      render: (record) => (
        <span className="block max-w-[220px]">
          <span className="block font-medium text-body-text">{record.action}</span>
          <span className="line-clamp-1 text-label text-muted">{record.description}</span>
        </span>
      ),
    },
    {
      key: 'module',
      label: 'MODULE',
      render: (record) => record.module,
    },
    {
      key: 'status',
      label: 'STATUS',
      render: (record) => (
        <StatusBadge label={statusStyle[record.status]?.label} variant={statusStyle[record.status]?.variant} />
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
            Administration
            <span className="px-1.5">/</span>
            <span className="text-primary">Audit Logs</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-main-heading font-semibold text-body-text">Audit Logs</h1>
            <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-primary uppercase">
              Directory log
            </span>
          </div>
          <p className="mt-1 max-w-3xl text-body leading-6 text-muted">
            Monitor system events, user actions, and security-related activities across clinic modules.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<RefreshCw />} onClick={() => setReloadKey((current) => current + 1)}>Refresh</Button>
          <Button icon={<Download />} onClick={exportCurrentLogs}>Export Logs</Button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total audit events" value={summary.total} hint="In the current result" icon={Shield} tone="text-primary bg-primary-light" />
        <StatCard label="Successful actions" value={successCount} hint="Completed events" icon={Shield} tone="text-success bg-[#DCFCE7]" valueClass="text-success" />
        <StatCard label="Failed actions" value={failedCount} hint="Sign-in and access failures" icon={ShieldAlert} tone="text-danger bg-[#FEE2E2]" valueClass="text-danger" />
        <StatCard label="Security alerts" value={warningCount} hint="Warning events" icon={AlertTriangle} tone="text-[#B45309] bg-[#FEF3C7]" valueClass="text-[#B45309]" />
      </section>

      <section className="rounded-[12px] border border-divider bg-white p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-5">
          <Select aria-label="User role" label="User role" value={draft.role} onChange={(value) => updateDraft('role', value)} placeholder="All roles" options={roleOptions} />
          <Select aria-label="Action type" label="Action type" value={draft.action} onChange={(value) => updateDraft('action', value)} placeholder="All actions" options={actionOptions} />
          <Select aria-label="Affected module" label="Affected module" value={draft.moduleName} onChange={(value) => updateDraft('moduleName', value)} placeholder="All modules" options={moduleOptions} />
          <Select aria-label="Status" label="Status" value={draft.status} onChange={(value) => updateDraft('status', value)} placeholder="All statuses" options={auditStatusOptions} />
          <Select aria-label="Date range" label="Date range" value={draft.range} onChange={(value) => updateDraft('range', value)} options={rangeOptions} />
        </div>
        {draft.range === 'custom' && (
          <div className="mt-3 max-w-md">
            <DateRangePicker
              label="Custom range"
              startDate={draft.customStart}
              endDate={draft.customEnd}
              onChange={({ startDate, endDate }) => setDraft((current) => ({ ...current, customStart: startDate, customEnd: endDate }))}
            />
          </div>
        )}
        <div className="mt-3">
          <SearchBar
            value={draft.query}
            onChange={(value) => updateDraft('query', value)}
            label="Search audit logs"
            placeholder="Search by user, log ID, action, or module..."
          />
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Active filters</span>
            <FilterText label={applied.query ? `Search: ${applied.query}` : 'Search: none'} />
            <FilterText label={applied.role || 'All roles'} />
            <FilterText label={applied.range === 'all' ? 'All dates' : rangeOptions.find((option) => option.value === applied.range)?.label} />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={resetFilters}>Reset filters</Button>
            <Button onClick={applyFilters}>Apply filters</Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
          <h2 className="text-section-heading font-semibold text-body-text">Immutable system audit trail</h2>
          <p className="mt-1 text-label text-muted">Directory records for the current filter. Select a row to inspect it.</p>
          <div className="mt-4">
            {error ? (
              <p className="rounded-[10px] border border-danger/20 bg-danger-light px-3 py-2 text-label text-danger">{error}</p>
            ) : (
              <Table
                columns={columns}
                data={pageRecords}
                rowKey="id"
                selectedRowKey={selected?.id}
                onRowClick={(record) => setSelectedId(record.id)}
                loading={loading}
                emptyVariant={filtersActive ? 'no-results' : 'no-data'}
                emptyTitle={filtersActive ? 'No matching logs' : 'No audit logs'}
                emptyDescription={filtersActive ? 'Try another role, action, module, status, or date range.' : 'Audit events will appear in this table.'}
                emptyAction={filtersActive ? <Button variant="secondary" onClick={resetFilters}>Reset filters</Button> : null}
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
                  {PAGE_SIZE_OPTIONS.map((size) => <option key={size} value={size}>{size}</option>)}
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

        <aside className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-section-heading font-semibold text-body-text">Audit event details</h2>
            {selected && (
              <button type="button" aria-label="Close details" onClick={() => setSelectedId(null)} className="text-muted">
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>
          {selected ? (
            <dl className="mt-4">
              <Detail label="Log ID" value={selected.id} />
              <Detail label="User" value={selected.actor} />
              <Detail label="User role" value={selected.role} />
              <Detail label="Action type" value={selected.action} />
              <Detail label="Module" value={selected.module} />
              <Detail label="Resource" value={selected.resource} />
              <Detail label="Date and time" value={`${formatAuditFullDate(selected.date)} · ${selected.time}`} />
              <Detail label="IP address" value={selected.ip} />
              <Detail label="Status" value={statusStyle[selected.status]?.label} />
              <div className="mt-3 rounded-[10px] border border-divider bg-app-background p-3">
                <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Activity description</p>
                <p className="mt-1 text-label leading-5 text-body-text">{selected.description}</p>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-body text-muted">Select a log row to read its details.</p>
          )}
        </aside>
      </div>
    </div>
  )
}

function StatCard({ label, value, hint, icon: Icon, tone, valueClass = 'text-body-text' }) {
  return (
    <article className="rounded-[12px] border border-divider bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{label}</p>
        <span className={`inline-flex size-8 items-center justify-center rounded-full ${tone}`}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <p className={`mt-2 text-[32px] leading-none font-semibold ${valueClass}`}>{value}</p>
      <p className="mt-3 text-label text-muted">{hint}</p>
    </article>
  )
}

function FilterText({ label }) {
  return <span className="rounded-full border border-divider bg-app-background px-2 py-0.5 text-[11px] font-medium text-body-text">{label}</span>
}

function Detail({ label, value }) {
  return (
    <div className="border-b border-divider py-2.5 last:border-b-0">
      <dt className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{label}</dt>
      <dd className="mt-1 text-body font-medium text-body-text">{value || '—'}</dd>
    </div>
  )
}

export default AuditLogs
