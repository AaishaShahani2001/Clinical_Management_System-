import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, UserPlus } from 'lucide-react'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import Checkbox from '../../../components/common/Checkbox.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Table from '../../../components/common/Table.jsx'
import {
  departmentOptions,
  formatUserDate,
  userInitials,
  userStatusOptions,
} from '../../../features/user-management/mockUsers.js'
import { useUserManagement } from '../../../features/user-management/useUserManagement.js'
import { showToast } from '../../../utils/showToast.jsx'
import { useRoleManagement } from './useRoleManagement.js'

const PAGE_SIZE = 8

function RoleAssignedStaff() {
  const { roleId } = useParams()
  const navigate = useNavigate()
  const { loading: rolesLoading, getRole } = useRoleManagement()
  const { users, assignUsersToRole } = useUserManagement()
  const role = getRole(roleId)
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignQuery, setAssignQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState([])

  const roster = useMemo(() => (
    role ? users.filter((user) => user.role === role.name) : []
  ), [role, users])

  const availableUsers = useMemo(() => {
    if (!role) return []
    const term = assignQuery.trim().toLowerCase()
    return users.filter((user) => {
      if (user.role === role.name) return false
      if (!term) return true
      return [user.name, user.email, user.licenseId, user.department, user.id, user.role]
        .some((value) => String(value || '').toLowerCase().includes(term))
    })
  }, [role, users, assignQuery])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return roster.filter((user) => {
      const matchesQuery = !term || [user.name, user.email, user.licenseId, user.department, user.id]
        .some((value) => String(value || '').toLowerCase().includes(term))
      const matchesDepartment = !department || user.department === department
      const matchesStatus = !status || user.status === status
      return matchesQuery && matchesDepartment && matchesStatus
    })
  }, [roster, query, department, status])

  if (rolesLoading && !role) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-body text-muted">Loading role...</p>
      </section>
    )
  }

  if (!role) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <h1 className="text-main-heading font-semibold text-body-text">Role not found</h1>
        <p className="mt-2 text-body text-muted">This role is no longer in the directory.</p>
        <Link to="/admin/roles" className="mt-4 inline-flex text-body font-semibold text-primary">
          Back to Roles
        </Link>
      </section>
    )
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageUsers = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const filtersActive = Boolean(query || department || status)
  const activeCount = roster.filter((user) => user.status === 'active').length

  function toggleSelected(userId, checked) {
    setSelectedIds((current) => (
      checked ? [...current, userId] : current.filter((id) => id !== userId)
    ))
  }

  async function assignSelected() {
    if (selectedIds.length === 0) return
    try {
      await assignUsersToRole(selectedIds, role.name)
      showToast(
        selectedIds.length === 1
          ? `1 account was assigned to ${role.name}.`
          : `${selectedIds.length} accounts were assigned to ${role.name}.`,
      )
      setSelectedIds([])
      setAssignQuery('')
      setAssignOpen(false)
      setPage(1)
    } catch (error) {
      showToast(error?.response?.data?.message || 'Unable to assign this role.', 'error')
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'STAFF MEMBER',
      render: (user) => (
        <span className="flex items-center gap-2">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
            {userInitials(user.name)}
          </span>
          <span className="min-w-0">
            <span className="block font-medium text-body-text">{user.name}</span>
            <span className="block truncate text-label text-muted">{user.email}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'licenseId',
      label: 'EMPLOYEE ID',
      render: (user) => user.licenseId || '—',
    },
    {
      key: 'department',
      label: 'DEPARTMENT',
      render: (user) => user.department || '—',
    },
    {
      key: 'createdAt',
      label: 'ASSIGNED DATE',
      render: (user) => formatUserDate(user.createdAt),
    },
    {
      key: 'status',
      label: 'STATUS',
      render: (user) => <StatusBadge status={user.status} />,
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (user) => (
        <span className="inline-flex items-center justify-end gap-1.5" onClick={(event) => event.stopPropagation()}>
          <ActionButton
            action="edit"
            label={`Edit ${user.name}`}
            onClick={() => navigate(`/admin/users/${user.id}/edit`)}
          />
          <ActionButton
            action="view"
            label={`View ${user.name}`}
            onClick={() => navigate(`/admin/users/${user.id}`)}
          />
        </span>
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
            Role Management
            <span className="px-1.5">/</span>
            Role Details
            <span className="px-1.5">/</span>
            <span className="text-primary">Assigned Staff</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-main-heading font-semibold text-body-text">Assigned Staff — {role.name}</h1>
            <span className="rounded-full bg-table-header px-2 py-0.5 text-[11px] font-semibold text-muted">{role.id}</span>
            <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-medium text-success">
              {activeCount} active
            </span>
          </div>
          <p className="mt-2 max-w-3xl text-body leading-6 text-muted">
            Each account has one role. Add User assigns that role when the account is created. Use Assign Users here to move an existing account onto this role.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<ArrowLeft />} onClick={() => navigate(`/admin/roles/${role.id}`)}>
            Back to Role Details
          </Button>
          <Button icon={<UserPlus />} onClick={() => setAssignOpen((open) => !open)}>
            Assign Users
          </Button>
        </div>
      </div>

      {assignOpen && (
        <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="text-section-heading font-semibold text-body-text">Assign existing users</h2>
              <p className="mt-1 max-w-2xl text-label leading-5 text-muted">
                Select accounts to move onto {role.name}. Their previous role is replaced, and the User Management table updates immediately.
              </p>
            </div>
            <Button variant="secondary" onClick={() => navigate('/admin/users/new')}>
              Add User
            </Button>
          </div>

          <div className="mt-4">
            <SearchBar
              value={assignQuery}
              onChange={setAssignQuery}
              label="Search users to assign"
              placeholder="Search by name, email, current role, or department..."
            />
          </div>

          {availableUsers.length === 0 ? (
            <p className="mt-4 text-body text-muted">
              {assignQuery.trim()
                ? 'No other directory accounts match that search.'
                : 'Every directory account already uses this role. Add a user to assign someone new.'}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-divider rounded-[10px] border border-divider">
              {availableUsers.map((user) => (
                <li key={user.id} className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <Checkbox
                    checked={selectedIds.includes(user.id)}
                    onChange={(checked) => toggleSelected(user.id, checked)}
                    label={user.name}
                    description={`${user.email} · currently ${user.role}${user.department ? ` · ${user.department}` : ''}`}
                  />
                  <StatusBadge status={user.status} />
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => {
                setAssignOpen(false)
                setSelectedIds([])
                setAssignQuery('')
              }}
            >
              Cancel
            </Button>
            <Button disabled={selectedIds.length === 0} onClick={assignSelected}>
              Assign selected
            </Button>
          </div>
        </section>
      )}

      <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <SearchBar
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
              label="Search assigned staff"
              placeholder="Search by name, employee ID, or department..."
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex">
            <Select
              aria-label="Filter by department"
              value={department}
              onChange={(value) => {
                setDepartment(value)
                setPage(1)
              }}
              placeholder="All departments"
              options={departmentOptions}
              className="lg:w-48"
            />
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(value) => {
                setStatus(value)
                setPage(1)
              }}
              placeholder="All statuses"
              options={userStatusOptions}
              className="lg:w-40"
            />
          </div>
        </div>

        <div className="mt-4">
          <Table
            columns={columns}
            data={pageUsers}
            rowKey="id"
            onRowClick={(user) => navigate(`/admin/users/${user.id}`)}
            emptyVariant={filtersActive ? 'no-results' : 'no-data'}
            emptyTitle={filtersActive ? 'No matching staff' : 'No assigned staff'}
            emptyDescription={
              filtersActive
                ? 'Try another name, department, or status.'
                : 'No directory accounts currently use this role.'
            }
            emptyAction={
              filtersActive
                ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery('')
                      setDepartment('')
                      setStatus('')
                      setPage(1)
                    }}
                  >
                    Reset filters
                  </Button>
                )
                : <Button icon={<UserPlus />} onClick={() => setAssignOpen(true)}>Assign Users</Button>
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
    </div>
  )
}

export default RoleAssignedStaff
