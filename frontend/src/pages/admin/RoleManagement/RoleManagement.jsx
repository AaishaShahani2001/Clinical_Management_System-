import { useMemo, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Download, LayoutGrid, Lock, Plus, RotateCcw, Shield, Users } from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Table from '../../../components/common/Table.jsx'
import { userInitials } from '../../../features/user-management/mockUsers.js'
import { useUserManagement } from '../../../features/user-management/useUserManagement.js'
import {
  ROLE_STATUSES,
  countPermissions,
  formatRoleDate,
  totalPermissionSlots,
} from './mockRoles.js'
import { useRoleManagement } from './useRoleManagement.js'

const PAGE_SIZE_OPTIONS = [5, 10]
const permissionTotal = totalPermissionSlots()

const typeOptions = [
  { value: 'system', label: 'System roles' },
  { value: 'custom', label: 'Custom roles' },
]

const roleDots = {
  admin: 'bg-danger',
  doctor: 'bg-primary',
  receptionist: 'bg-success',
  patient: 'bg-[#64748B]',
  billing: 'bg-[#7C3AED]',
  client: 'bg-warning',
}

const permissionBars = {
  admin: 'bg-primary',
  doctor: 'bg-primary',
  receptionist: 'bg-success',
  patient: 'bg-[#94A3B8]',
  billing: 'bg-[#7C3AED]',
  client: 'bg-warning',
}

const avatarTones = [
  'bg-primary-light text-primary',
  'bg-[#E0E7FF] text-[#3730A3]',
  'bg-[#DCFCE7] text-success',
]

function splitRoleId(id) {
  const match = String(id).match(/^(.*-)(\d+)$/)
  if (!match) return { prefix: `#${id}`, number: '' }
  return { prefix: `#${match[1]}`, number: match[2] }
}

function rosterMarks(role, users) {
  return users
    .filter((user) => user.role === role.name)
    .map((user) => userInitials(user.name))
    .slice(0, 3)
}

function exportRoles(roles) {
  const headers = ['Role ID', 'Role name', 'Description', 'Type', 'Assigned users', 'Permissions', 'Status', 'Created']
  const lines = roles.map((role) => [
    role.id,
    role.name,
    role.description,
    role.system ? 'System' : 'Custom',
    role.assignedUsers,
    countPermissions(role.permissions),
    role.status,
    role.createdAt,
  ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
  const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'roles.csv'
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
      <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div>
    </article>
  )
}

function AssignedUsers({ role, users }) {
  const marks = rosterMarks(role, users)
  return (
    <span className="inline-flex items-center gap-2">
      {marks.length > 0 && (
        <span className="flex -space-x-2">
          {marks.map((mark, index) => (
            <span
              key={`${mark}-${index}`}
              className={`inline-flex size-7 items-center justify-center rounded-full border-2 border-white text-[10px] font-semibold ${avatarTones[index % avatarTones.length]}`}
            >
              {mark}
            </span>
          ))}
        </span>
      )}
      <span className="text-label font-medium whitespace-nowrap text-body-text">
        {role.assignedUsers} {role.assignedUsers === 1 ? 'user' : 'users'}
      </span>
    </span>
  )
}

function PermissionMeter({ role }) {
  const count = countPermissions(role.permissions)
  const percent = permissionTotal ? Math.round((count / permissionTotal) * 100) : 0
  const complete = permissionTotal > 0 && count === permissionTotal
  return (
    <span className="block min-w-[148px]">
      <span className="flex items-baseline justify-between gap-3 text-label">
        <span className="font-medium text-body-text">
          {complete ? `${count} / ${permissionTotal}` : `${count} permissions`}
        </span>
        <span className="text-muted">{complete ? '100% (All)' : `${percent}%`}</span>
      </span>
      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-table-header">
        <span
          className={`block h-full rounded-full ${permissionBars[role.key] || 'bg-primary'}`}
          style={{ width: `${percent}%` }}
        />
      </span>
    </span>
  )
}

export function RoleManagementLayout() {
  return <Outlet />
}

function RoleManagementPage() {
  const navigate = useNavigate()
  const { roles } = useRoleManagement()
  const { users } = useUserManagement()
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortBy, setSortBy] = useState('id')
  const [sortDirection, setSortDirection] = useState('asc')

  const directoryRoles = useMemo(() => roles.map((role) => ({
    ...role,
    assignedUsers: users.filter((user) => user.role === role.name).length,
  })), [roles, users])
  const departmentCount = new Set(users.map((user) => user.department).filter(Boolean)).size
  const systemCount = directoryRoles.filter((role) => role.system).length
  const customRoles = directoryRoles.filter((role) => !role.system)
  const assignedTotal = directoryRoles.reduce((total, role) => total + role.assignedUsers, 0)
  const coveredUsers = directoryRoles
    .filter((role) => role.status === ROLE_STATUSES.ACTIVE)
    .reduce((total, role) => total + role.assignedUsers, 0)
  const coverage = assignedTotal === 0 ? 100 : Math.round((coveredUsers / assignedTotal) * 100)
  const allActive = directoryRoles.every((role) => role.status === ROLE_STATUSES.ACTIVE)
  const customHint = customRoles.length
    ? customRoles.slice(0, 2).map((role) => role.name).join(' & ')
    : 'None added yet'

  const filteredRoles = useMemo(() => {
    const term = query.trim().toLowerCase()
    return directoryRoles.filter((role) => {
      const matchesQuery = !term || [role.id, role.name, role.description]
        .some((value) => String(value).toLowerCase().includes(term))
      const matchesType = !typeFilter || (typeFilter === 'system' ? role.system : !role.system)
      return matchesQuery && matchesType
    })
  }, [directoryRoles, query, typeFilter])

  const sortedRoles = useMemo(() => {
    const list = [...filteredRoles]
    const direction = sortDirection === 'desc' ? -1 : 1
    list.sort((left, right) => {
      const leftValue = sortBy === 'permissions' ? countPermissions(left.permissions) : left[sortBy]
      const rightValue = sortBy === 'permissions' ? countPermissions(right.permissions) : right[sortBy]
      if (typeof leftValue === 'number' && typeof rightValue === 'number') {
        return (leftValue - rightValue) * direction
      }
      return String(leftValue ?? '').localeCompare(String(rightValue ?? '')) * direction
    })
    return list
  }, [filteredRoles, sortBy, sortDirection])

  const totalPages = Math.max(1, Math.ceil(sortedRoles.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pageRoles = sortedRoles.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const filtersActive = Boolean(query || typeFilter)

  function resetFilters() {
    setQuery('')
    setTypeFilter('')
    setPage(1)
  }

  const columns = [
    {
      key: 'id',
      label: 'ROLE ID',
      sortable: true,
      render: (role) => {
        const parts = splitRoleId(role.id)
        return (
          <span className="flex flex-col leading-tight">
            <span className="text-[11px] font-semibold tracking-[0.04em] text-muted">{parts.prefix}</span>
            <span className="text-body font-semibold text-body-text">{parts.number || role.id}</span>
          </span>
        )
      },
    },
    {
      key: 'name',
      label: 'ROLE NAME',
      sortable: true,
      render: (role) => (
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${roleDots[role.key] || 'bg-primary'}`} />
          <span className="font-medium text-body-text">{role.name}</span>
          {role.status !== ROLE_STATUSES.ACTIVE && <StatusBadge status={role.status} />}
        </span>
      ),
    },
    {
      key: 'description',
      label: 'SCOPE & DESCRIPTION',
      render: (role) => (
        <span className="line-clamp-1 max-w-[240px] text-label text-muted">{role.description}</span>
      ),
    },
    {
      key: 'system',
      label: 'ROLE TYPE',
      sortable: true,
      render: (role) => (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${
          role.system ? 'bg-table-header text-body-text' : 'bg-primary-light text-primary'
        }`}
        >
          {role.system ? (
            <Lock aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
          ) : (
            <LayoutGrid aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
          )}
          {role.system ? 'System Role' : 'Custom Role'}
        </span>
      ),
    },
    {
      key: 'assignedUsers',
      label: 'ASSIGNED USERS',
      sortable: true,
      render: (role) => <AssignedUsers role={role} users={users} />,
    },
    {
      key: 'permissions',
      label: 'PERMISSIONS',
      sortable: true,
      render: (role) => <PermissionMeter role={role} />,
    },
    {
      key: 'createdAt',
      label: 'LAST UPDATED',
      sortable: true,
      render: (role) => <span className="whitespace-nowrap text-label text-muted">{formatRoleDate(role.createdAt)}</span>,
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-main-heading font-semibold text-body-text">Role Management</h1>
            <span className="rounded-full bg-primary-light px-2.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-primary">
              RBAC Security Engine v2.4
            </span>
          </div>
          <p className="mt-2 max-w-3xl text-body leading-6 text-muted">
            Manage system roles, permissions and user access. Enforce least-privilege clinical boundaries and institutional governance across Fuchsius departments.
          </p>
        </div>
        <Button icon={<Plus />} onClick={() => navigate('/admin/roles/new')}>
          Create Role
        </Button>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total defined roles"
          value={directoryRoles.length}
          icon={Shield}
          iconClass="bg-primary-light text-primary"
          accentClass="border-t-primary"
        >
          <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary">
            {allActive ? 'Active in Clinic' : `${directoryRoles.filter((role) => role.status === ROLE_STATUSES.ACTIVE).length} active`}
          </span>
          <span className="text-label text-muted">Across {departmentCount} departments</span>
        </SummaryCard>

        <SummaryCard
          label="System built-in"
          value={systemCount}
          icon={Lock}
          iconClass="bg-table-header text-body-text"
          accentClass="border-t-[#CBD5E1]"
        >
          <span className="rounded-full bg-table-header px-2 py-0.5 text-[11px] font-medium text-body-text">
            Built-in Protected
          </span>
          <span className="text-label text-muted">Core schema locks</span>
        </SummaryCard>

        <SummaryCard
          label="Custom modular"
          value={customRoles.length}
          icon={LayoutGrid}
          iconClass="bg-primary-light text-primary"
          accentClass="border-t-primary"
        >
          <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary">
            Departments
          </span>
          <span className="text-label text-muted">{customHint}</span>
        </SummaryCard>

        <SummaryCard
          label="Assigned roster"
          value={assignedTotal}
          icon={Users}
          iconClass="bg-[#DCFCE7] text-success"
          accentClass="border-t-success"
        >
          <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-medium text-success">
            {coverage}% Coverage
          </span>
          <span className="text-label text-muted">{coveredUsers} of {assignedTotal} users</span>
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
              label="Search roles"
              placeholder="Search by role name, identifier or keyword..."
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <Select
              aria-label="Role type"
              value={typeFilter}
              onChange={(value) => {
                setTypeFilter(value)
                setPage(1)
              }}
              placeholder="Role type: All types"
              options={typeOptions}
              className="sm:w-52"
            />
            <Button variant="secondary" icon={<RotateCcw />} onClick={resetFilters}>
              Reset Filters
            </Button>
            <Button variant="secondary" icon={<Download />} onClick={() => exportRoles(sortedRoles)}>
              Export Matrix
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <Table
            columns={columns}
            data={pageRoles}
            rowKey="id"
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={(key, direction) => {
              setSortBy(key)
              setSortDirection(direction)
            }}
            onRowClick={(role) => navigate(`/admin/roles/${role.id}`)}
            emptyVariant={filtersActive ? 'no-results' : 'no-data'}
            emptyTitle={filtersActive ? 'No matching roles' : 'No roles yet'}
            emptyDescription={
              filtersActive
                ? 'Try another name, identifier, or role type.'
                : 'Create a role to start assigning permissions.'
            }
            emptyAction={
              filtersActive
                ? <Button variant="secondary" onClick={resetFilters}>Reset Filters</Button>
                : <Button icon={<Plus />} onClick={() => navigate('/admin/roles/new')}>Create Role</Button>
            }
          />
        </div>

        {sortedRoles.length > 0 && (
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
              totalItems={sortedRoles.length}
              itemsPerPage={pageSize}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-[12px] border border-divider bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-primary-light text-primary">
            <Shield aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </span>
          <div>
            <h2 className="text-body font-semibold text-body-text">Clinical role segregation</h2>
            <p className="mt-1 max-w-2xl text-label leading-5 text-muted">
              System roles stay in the directory, and Clinic Administrator permissions stay locked. Assigned user counts come from the live user directory.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate('/admin/audit')}>
            Audit Trail
          </Button>
          <Button onClick={() => exportRoles(sortedRoles)}>
            Permissions Matrix
          </Button>
        </div>
      </section>
    </div>
  )
}

export default RoleManagementPage
