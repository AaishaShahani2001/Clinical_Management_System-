import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Lock, Pencil, Power, Shield, UserPlus, Users } from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import { ConfirmationDialog } from '../../../components/common/Overlays.jsx'
import { userInitials } from '../../../features/user-management/mockUsers.js'
import { useUserManagement } from '../../../features/user-management/useUserManagement.js'
import {
  ROLE_STATUSES,
  countPermissions,
  formatRoleDate,
  permissionGroups,
  totalPermissionSlots,
} from './mockRoles.js'
import { useRoleManagement } from './useRoleManagement.js'

const actionLabels = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete / Manage',
}

const clinicalKeys = new Set([
  'admin.patients',
  'admin.records',
  'admin.prescriptions',
  'admin.doctors',
  'reception.patients',
  'doctor.consultations',
  'doctor.history',
  'doctor.records',
  'doctor.prescriptions',
  'doctor.rx',
  'patient.record',
  'patient.consultations',
  'patient.prescriptions',
])

function staffForRole(role, users) {
  return users.filter((user) => user.role === role.name)
}

function grantedSections(permissions) {
  const sections = []
  permissionGroups.forEach((group) => {
    const granted = (permissions[group.key] || []).filter((action) => group.actions.includes(action))
    if (granted.length === 0) return
    let section = sections.find((item) => item.id === group.section)
    if (!section) {
      section = { id: group.section, label: group.sectionLabel, modules: [] }
      sections.push(section)
    }
    section.modules.push({ ...group, granted })
  })
  return sections
}

function RoleDetails() {
  const { roleId } = useParams()
  const navigate = useNavigate()
  const { loading, getRole, setRoleStatus, deleteRole } = useRoleManagement()
  const { users } = useUserManagement()
  const role = getRole(roleId)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)

  if (loading && !role) {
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

  const staff = staffForRole(role, users)
  const preview = staff.slice(0, 4)
  const isActive = role.status === ROLE_STATUSES.ACTIVE
  const selected = countPermissions(role.permissions)
  const total = totalPermissionSlots()
  const percent = total ? Math.round((selected / total) * 100) : 0
  const sensitive = permissionGroups.filter((group) => (
    clinicalKeys.has(group.key) && (role.permissions[group.key] || []).length > 0
  )).length
  const sections = grantedSections(role.permissions)
  const peopleLabel = role.key === 'doctor' ? 'Clinicians in this role' : 'People in this role'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
            Administration
            <span className="px-1.5">/</span>
            Role Management
            <span className="px-1.5">/</span>
            <span className="text-primary">Role Details</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-main-heading font-semibold text-body-text">Role Details — {role.name}</h1>
            <span className="rounded-full bg-table-header px-2 py-0.5 text-[11px] font-semibold text-muted">{role.id}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<ArrowLeft />} onClick={() => navigate('/admin/roles')}>
            Back to Roles
          </Button>
          <Button variant="secondary" icon={<Pencil />} onClick={() => navigate(`/admin/roles/${role.id}/edit`)}>
            Edit Role
          </Button>
          <Button
            variant="secondary"
            icon={<Power />}
            disabled={role.protected}
            onClick={() => {
              if (role.protected) return
              if (isActive) setConfirmDeactivate(true)
              else void setRoleStatus(role.id, ROLE_STATUSES.ACTIVE)
            }}
          >
            {isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <Button icon={<UserPlus />} onClick={() => navigate(`/admin/roles/${role.id}/staff`)}>
            Assign Users
          </Button>
        </div>
      </div>

      <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex gap-3">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-primary-light text-primary">
              <Shield aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-section-heading font-semibold text-body-text">{role.name}</h2>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  role.system ? 'bg-table-header text-muted' : 'bg-primary-light text-primary'
                }`}
                >
                  {role.system ? 'System Role' : 'Custom Role'}
                </span>
                <StatusBadge status={role.status} />
                {role.protected && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                    <Lock aria-hidden="true" className="size-3.5" />
                    Locked
                  </span>
                )}
              </div>
              <p className="mt-2 max-w-2xl text-body leading-6 text-muted">{role.description}</p>
            </div>
          </div>
          <div className="text-label text-muted lg:text-right">
            <p>Created {formatRoleDate(role.createdAt)}</p>
            <p className="mt-1">Role ID {role.id}</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => navigate(`/admin/roles/${role.id}/staff`)}
          className="rounded-[12px] border border-divider bg-white p-4 text-left transition-colors hover:border-primary"
        >
          <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Assigned staff</p>
          <p className="mt-2 text-[32px] leading-none font-semibold text-body-text">{staff.length}</p>
          <p className="mt-3 text-label text-primary">In the clinic directory</p>
        </button>
        <article className="rounded-[12px] border border-divider bg-white p-4">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Total permissions</p>
          <p className="mt-2 text-[32px] leading-none font-semibold text-body-text">
            {selected}
            <span className="ml-1 text-body font-medium text-muted">/ {total}</span>
          </p>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-table-header">
              <div className="h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
            </div>
            <span className="text-label font-medium text-success">{percent}%</span>
          </div>
        </article>
        <article className="rounded-[12px] border border-divider bg-white p-4">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Sensitive modules</p>
          <p className="mt-2 text-[32px] leading-none font-semibold text-body-text">{sensitive}</p>
          <p className="mt-3 text-label text-muted">Involve clinical scope</p>
        </article>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
          <h2 className="text-section-heading font-semibold text-body-text">Assigned permissions matrix</h2>
          <p className="mt-1 text-label text-muted">Granted actions for this role, grouped by portal.</p>
          {sections.length === 0 ? (
            <p className="mt-4 text-body text-muted">No permissions are granted yet.</p>
          ) : (
            <div className="mt-4 flex flex-col gap-5">
              {sections.map((section) => {
                const grantedCount = section.modules.reduce((sum, module) => sum + module.granted.length, 0)
                const slotCount = section.modules.reduce((sum, module) => sum + module.actions.length, 0)
                return (
                  <div key={section.id}>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-[11px] font-semibold tracking-[0.08em] text-primary uppercase">{section.label}</h3>
                      <span className="text-label text-muted">{grantedCount} of {slotCount} granted</span>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                      {section.modules.map((module) => (
                        <article key={module.key} className="rounded-[12px] border border-divider p-3">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-body font-semibold text-body-text">{module.label}</h4>
                            <span className="shrink-0 text-[11px] font-medium text-success">
                              {module.granted.length} of {module.actions.length}
                            </span>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {module.granted.map((action) => (
                              <span key={action} className="inline-flex items-center gap-1.5 rounded-full border border-divider bg-app-background px-2.5 py-1 text-[12px] text-body-text">
                                <Check aria-hidden="true" className="size-3 text-success" strokeWidth={2.4} />
                                {actionLabels[action]}
                              </span>
                            ))}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
            <h2 className="text-section-heading font-semibold text-body-text">Role record</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {staff.length === 0 ? (
                <li className="text-body text-muted">No directory accounts use this role yet.</li>
              ) : staff.map((user) => (
                <li key={user.id} className="border-b border-divider pb-3 last:border-b-0 last:pb-0">
                  <p className="text-body font-medium text-body-text">{user.name}</p>
                  <p className="mt-1 text-label leading-5 text-muted">
                    Listed as {role.name}{user.department ? ` in ${user.department}` : ''}. Recorded {formatRoleDate(user.createdAt)}.
                  </p>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => navigate('/admin/audit')}
              className="mt-4 text-label font-semibold text-primary"
            >
              Open audit logs
            </button>
          </section>

          <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-section-heading font-semibold text-body-text">{peopleLabel}</h2>
              <span className="text-label text-muted">{staff.length}</span>
            </div>
            <ul className="mt-3 flex flex-col gap-3">
              {preview.length === 0 ? (
                <li className="text-body text-muted">No matching accounts.</li>
              ) : preview.map((user) => (
                <li key={user.id} className="flex items-center gap-2">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
                    {userInitials(user.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-medium text-body-text">{user.name}</span>
                    <span className="block truncate text-label text-muted">{user.department || user.licenseId}</span>
                  </span>
                  <Check aria-hidden="true" className="size-4 shrink-0 text-success" />
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => navigate(`/admin/roles/${role.id}/staff`)}
              className="mt-4 inline-flex items-center gap-1 text-label font-semibold text-primary"
            >
              <Users aria-hidden="true" className="size-3.5" />
              View all
            </button>
            {!role.system && (
              <Button
                className="mt-4"
                variant="danger"
                disabled={staff.length > 0}
                onClick={() => setConfirmDelete(true)}
              >
                Delete role
              </Button>
            )}
            {!role.system && staff.length > 0 && (
              <p className="mt-2 text-label text-muted">
                Reassign the {staff.length} {staff.length === 1 ? 'account' : 'accounts'} in this role before deleting it.
              </p>
            )}
          </section>
        </aside>
      </div>

      <ConfirmationDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteRole(role.id)
          setConfirmDelete(false)
          navigate('/admin/roles')
        }}
        title="Delete role"
        message={`Delete ${role.name}? ${staff.length} directory ${staff.length === 1 ? 'account uses' : 'accounts use'} this role.`}
        confirmText="Delete role"
        cancelText="Cancel"
      />

      <ConfirmationDialog
        isOpen={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={async () => {
          await setRoleStatus(role.id, ROLE_STATUSES.INACTIVE)
          setConfirmDeactivate(false)
        }}
        title="Deactivate role"
        message={`Deactivate ${role.name}? ${staff.length} directory ${staff.length === 1 ? 'account remains' : 'accounts remain'} linked by role name.`}
        confirmText="Deactivate"
        cancelText="Cancel"
      />
    </div>
  )
}

export default RoleDetails
