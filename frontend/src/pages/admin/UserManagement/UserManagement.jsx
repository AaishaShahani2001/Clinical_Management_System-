import { useMemo, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Download, Plus, Shield, UserCheck, UserX, Users } from 'lucide-react'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Table from '../../../components/common/Table.jsx'
import { ConfirmationDialog } from '../../../components/common/Overlays.jsx'
import { ROLES } from '../../../utils/roles.js'
import {
  USER_STATUSES,
  roleOptionsFromDirectory,
  userInitials,
  userStatusOptions,
} from '../../../features/user-management/mockUsers.js'
import { useUserManagement } from '../../../features/user-management/useUserManagement.js'
import { useRoleManagement } from '../RoleManagement/useRoleManagement.js'

const PAGE_SIZE_OPTIONS = [5, 8, 10]

function countByStatus(users, status) {
  return users.filter((user) => user.status === status).length
}

function splitPhone(phone) {
  const parts = String(phone).trim().split(/\s+/)
  if (parts.length < 3) return { top: phone, bottom: '' }
  return {
    top: parts.slice(0, 2).join(' '),
    bottom: parts.slice(2).join(' '),
  }
}

function rolePillClass(role) {
  if (role === ROLES.CLINIC_ADMINISTRATOR) return 'border-primary/30 bg-primary-light text-primary'
  if (role === ROLES.DOCTOR) return 'border-[#BFDBFE] bg-white text-primary'
  return 'border-divider bg-white text-body-text'
}

function exportUsers(users) {
  const headers = ['User ID', 'Full name', 'Email', 'Phone', 'Role', 'Status', 'Department', 'Last login']
  const lines = users.map((user) => [
    user.id,
    user.name,
    user.email,
    user.phone,
    user.role,
    user.status,
    user.department ?? '',
    user.lastLogin ?? '',
  ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
  const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'users.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function UserManagementLayout() {
  return <Outlet />
}

function UserManagementPage() {
  const navigate = useNavigate()
  const { users, loading, error, setUserStatus, deleteUser } = useUserManagement()
  const { roles } = useRoleManagement()
  const roleOptions = roleOptionsFromDirectory(roles)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [sortBy, setSortBy] = useState('id')
  const [sortDirection, setSortDirection] = useState('desc')
  const [pendingDelete, setPendingDelete] = useState(null)

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const next = users.filter((user) => {
      const matchesQuery = !needle
        || user.name.toLowerCase().includes(needle)
        || user.email.toLowerCase().includes(needle)
        || user.id.toLowerCase().includes(needle)
      const matchesRole = !roleFilter || user.role === roleFilter
      const matchesStatus = !statusFilter || user.status === statusFilter
      return matchesQuery && matchesRole && matchesStatus
    })

    next.sort((left, right) => {
      const leftValue = String(left[sortBy] ?? '').toLowerCase()
      const rightValue = String(right[sortBy] ?? '').toLowerCase()
      const compared = leftValue.localeCompare(rightValue)
      return sortDirection === 'asc' ? compared : -compared
    })

    return next
  }, [users, query, roleFilter, statusFilter, sortBy, sortDirection])

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pageUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeCount = countByStatus(users, USER_STATUSES.ACTIVE)
  const inactiveCount = countByStatus(users, USER_STATUSES.INACTIVE)
  const activePercent = users.length ? Math.round((activeCount / users.length) * 100) : 0
  const filtersActive = Boolean(query || roleFilter || statusFilter)

  function updateQuery(value) {
    setQuery(value)
    setPage(1)
  }

  function updateRole(value) {
    setRoleFilter(value)
    setPage(1)
  }

  function updateStatus(value) {
    setStatusFilter(value)
    setPage(1)
  }

  function resetFilters() {
    setQuery('')
    setRoleFilter('')
    setStatusFilter('')
    setPage(1)
  }

  async function toggleStatus(user) {
    const nextStatus = user.status === USER_STATUSES.ACTIVE
      ? USER_STATUSES.INACTIVE
      : USER_STATUSES.ACTIVE
    await setUserStatus(user.id, nextStatus)
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    await deleteUser(pendingDelete.id)
    setPendingDelete(null)
  }

  const columns = [
    {
      key: 'id',
      label: 'USER ID',
      sortable: true,
      render: (user) => (
        <span className="block text-[12px] leading-4 text-muted">
          <span className="block">#{user.id.slice(0, 4)}-</span>
          <span className="block">{user.id.slice(4)}</span>
        </span>
      ),
    },
    {
      key: 'name',
      label: 'STAFF MEMBER',
      sortable: true,
      render: (user) => (
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
            {userInitials(user.name)}
          </span>
          <span className="min-w-0">
            <span className="block font-medium text-body-text">{user.name}</span>
            <span className="block text-[12px] leading-4 text-muted">{user.department || user.role}</span>
          </span>
        </span>
      ),
    },
    { key: 'email', label: 'EMAIL ADDRESS', sortable: true },
    {
      key: 'phone',
      label: 'PHONE NUMBER',
      render: (user) => {
        const phone = splitPhone(user.phone)
        return (
          <span className="block text-[13px] leading-4 text-body-text">
            <span className="block">{phone.top}</span>
            {phone.bottom && <span className="block text-muted">{phone.bottom}</span>}
          </span>
        )
      },
    },
    {
      key: 'role',
      label: 'ASSIGNED ROLE',
      sortable: true,
      render: (user) => (
        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${rolePillClass(user.role)}`}>
          {user.role}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'ACCOUNT STATUS',
      sortable: true,
      render: (user) => <StatusBadge status={user.status} />,
    },
    {
      key: 'createdAt',
      label: 'REGISTERED',
      sortable: true,
      render: (user) => user.createdAt || '—',
    },
    {
      key: 'lastLogin',
      label: 'LAST LOGIN',
      sortable: true,
      render: (user) => user.lastLogin || '—',
    },
    {
      key: 'actions',
      label: 'ACTIONS',
      align: 'right',
      render: (user) => {
        const activating = user.status !== USER_STATUSES.ACTIVE
        return (
          <span className="inline-flex items-center justify-end gap-1.5" onClick={(event) => event.stopPropagation()}>
            <ActionButton
              action="view"
              label={`View ${user.name}`}
              onClick={() => navigate(`/admin/users/${user.id}`)}
            />
            <ActionButton
              action="edit"
              label={`Edit ${user.name}`}
              onClick={() => navigate(`/admin/users/${user.id}/edit`)}
            />
            <button
              type="button"
              aria-label={activating ? `Activate ${user.name}` : `Deactivate ${user.name}`}
              title={activating ? 'Activate' : 'Deactivate'}
              onClick={() => toggleStatus(user)}
              className={`inline-flex size-[36px] shrink-0 items-center justify-center rounded-[6px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                activating
                  ? 'bg-primary-light text-success hover:bg-[#BBF7D0]'
                  : 'bg-table-header text-body-text hover:bg-divider'
              }`}
            >
              {activating ? (
                <UserCheck aria-hidden="true" className="size-4" strokeWidth={1.8} />
              ) : (
                <UserX aria-hidden="true" className="size-4" strokeWidth={1.8} />
              )}
            </button>
            <ActionButton
              action="delete"
              label={`Delete ${user.name}`}
              onClick={() => setPendingDelete(user)}
            />
          </span>
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="rounded-[10px] border border-danger/20 bg-danger-light px-3 py-2 text-label text-danger">{error}</p>
      )}
      {loading && (
        <p className="text-label text-muted">Loading users...</p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-main-heading font-semibold text-body-text">User Management</h1>
          <p className="mt-1 max-w-2xl text-body leading-6 text-muted">
            Manage system users, clinical privileges, and account status across departments.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<Download />} onClick={() => exportUsers(filteredUsers)}>
            Export CSV
          </Button>
          <Button icon={<Plus />} onClick={() => navigate('/admin/users/new')}>
            Add User
          </Button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Total users</p>
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-light text-primary">
              <Users aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </span>
          </div>
          <p className="mt-2 text-[28px] leading-none font-semibold text-body-text">{users.length}</p>
          <p className="mt-3 text-label text-muted">Across {roleOptions.length} clinical roles</p>
        </article>

        <article className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Active users</p>
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#DCFCE7] text-success">
              <UserCheck aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </span>
          </div>
          <p className="mt-2 text-[28px] leading-none font-semibold text-body-text">{activeCount}</p>
          <div className="mt-3">
            <div className="flex items-center justify-between gap-3 text-label">
              <span className="text-muted">{activePercent}% active workforce</span>
              <span className="font-medium text-success">{activePercent}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-table-header">
              <div className="h-full rounded-full bg-success" style={{ width: `${activePercent}%` }} />
            </div>
          </div>
        </article>

        <article className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Inactive users</p>
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-danger-light text-danger">
              <UserX aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </span>
          </div>
          <p className="mt-2 text-[28px] leading-none font-semibold text-body-text">{inactiveCount}</p>
          <p className="mt-3 text-label text-danger">{inactiveCount} accounts</p>
        </article>

        <article className="rounded-[12px] border border-divider bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Configured roles</p>
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-light text-primary">
              <Shield aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </span>
          </div>
          <p className="mt-2 text-[28px] leading-none font-semibold text-body-text">{roles.length}</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-label text-muted">RBAC defined roles</span>
            <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary">Strict access</span>
          </div>
        </article>
      </section>

      <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <SearchBar
              value={query}
              onChange={updateQuery}
              label="Search users"
              placeholder="Search by name, email, or user ID"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={updateRole}
              placeholder="All roles"
              options={roleOptions}
              className="lg:w-48"
            />
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={updateStatus}
              placeholder="All statuses"
              options={userStatusOptions}
              className="lg:w-40"
            />
          </div>
          <p className="shrink-0 text-label text-muted">
            Showing {pageUsers.length} of {filteredUsers.length} entries
          </p>
          <button
            type="button"
            onClick={resetFilters}
            disabled={!filtersActive}
            className="w-fit text-label font-medium text-primary hover:text-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset filters
          </button>
        </div>

        <div className="mt-4">
          <Table
            columns={columns}
            data={pageUsers}
            rowKey="id"
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={(key, direction) => {
              setSortBy(key)
              setSortDirection(direction)
            }}
            onRowClick={(user) => navigate(`/admin/users/${user.id}`)}
            emptyVariant={filtersActive ? 'no-results' : 'no-data'}
            emptyTitle={filtersActive ? 'No matching users' : 'No users yet'}
            emptyDescription={
              filtersActive
                ? 'Try another name, email, role, or status.'
                : 'Add a user to start the clinic directory.'
            }
            emptyAction={
              filtersActive
                ? <Button variant="secondary" onClick={resetFilters}>Reset filters</Button>
                : <Button icon={<Plus />} onClick={() => navigate('/admin/users/new')}>Add User</Button>
            }
          />
        </div>

        {filteredUsers.length > 0 && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
              totalItems={filteredUsers.length}
              itemsPerPage={pageSize}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>

      <ConfirmationDialog
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Delete user"
        message={
          pendingDelete
            ? `Delete ${pendingDelete.name}? This removes the account from the directory.`
            : ''
        }
        confirmText="Delete user"
        cancelText="Cancel"
      />
    </div>
  )
}

export default UserManagementPage
