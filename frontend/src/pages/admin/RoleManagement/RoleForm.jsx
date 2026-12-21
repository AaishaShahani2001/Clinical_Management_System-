import { Fragment, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Hash, Shield, ShieldCheck } from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import Checkbox from '../../../components/common/Checkbox.jsx'
import InputField from '../../../components/common/InputField.jsx'
import Textarea from '../../../components/common/Textarea.jsx'
import {
  ROLE_STATUSES,
  countPermissions,
  permissionActions,
  permissionGroups,
  totalPermissionSlots,
} from './mockRoles.js'
import { useRoleManagement } from './useRoleManagement.js'
import { useUserManagement } from '../../../features/user-management/useUserManagement.js'
import { nameError, personName } from '../../../utils/fieldRules.js'
import { showToast } from '../../../utils/showToast.jsx'

const DESCRIPTION_LIMIT = 240

const actionLabels = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete / Manage',
}

function emptyPermissions() {
  return Object.fromEntries(permissionGroups.map((group) => [group.key, []]))
}

function emptyValues() {
  return {
    name: '',
    description: '',
    status: ROLE_STATUSES.ACTIVE,
    permissions: emptyPermissions(),
  }
}

function valuesFromRole(role) {
  return {
    name: role.name,
    description: role.description,
    status: role.status,
    permissions: Object.fromEntries(
      permissionGroups.map((group) => [group.key, [...(role.permissions[group.key] || [])]]),
    ),
  }
}

function nextRoleCode(roles) {
  const max = roles.reduce((highest, role) => {
    const number = Number(String(role.id).replace(/\D/g, ''))
    return Number.isFinite(number) ? Math.max(highest, number) : highest
  }, 0)
  return `ROL-${String(max + 1).padStart(3, '0')}`
}

function permissionSections() {
  const sections = []
  permissionGroups.forEach((group) => {
    const current = sections[sections.length - 1]
    if (!current || current.id !== group.section) {
      sections.push({ id: group.section, label: group.sectionLabel, groups: [group] })
    } else {
      current.groups.push(group)
    }
  })
  return sections
}

function validateRole(values, { nameTaken }) {
  const errors = {}
  const name = values.name.trim()
  const description = values.description.trim()

  const nameMessage = nameError(name, 'Enter a role name.')
  if (nameMessage) errors.name = nameMessage
  else if (nameTaken) errors.name = 'A role with this name already exists.'

  if (!description) errors.description = 'Enter a short description.'
  else if (description.length > DESCRIPTION_LIMIT) errors.description = `Keep the description under ${DESCRIPTION_LIMIT} characters.`

  return errors
}

export function PermissionMatrix({ permissions, onToggle, locked = false }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse">
        <thead>
          <tr className="border-b border-divider bg-table-header text-left text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
            <th className="px-4 py-3">Module</th>
            {permissionActions.map((action) => (
              <th key={action} className="w-[18%] px-3 py-3 text-center">{actionLabels[action]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {permissionSections().map((section) => (
            <Fragment key={section.id}>
              <tr>
                <td colSpan={permissionActions.length + 1} className="bg-primary-light px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-primary uppercase">
                  {section.label}
                </td>
              </tr>
              {section.groups.map((group) => (
                <tr key={group.key} className="border-b border-divider last:border-b-0">
                  <td className="px-4 py-3 text-body font-medium text-body-text">{group.label}</td>
                  {permissionActions.map((action) => {
                    const available = group.actions.includes(action)
                    const checked = (permissions[group.key] || []).includes(action)
                    return (
                      <td key={action} className="px-3 py-3 text-center">
                        {available ? (
                          <span className="inline-flex justify-center">
                            <Checkbox
                              checked={checked}
                              disabled={locked}
                              aria-label={`${section.label} ${group.label} ${actionLabels[action]}`}
                              onChange={() => onToggle?.(group.key, action)}
                            />
                          </span>
                        ) : (
                          <span className="text-label text-muted">—</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RoleFormFields() {
  const { roleId } = useParams()
  const navigate = useNavigate()
  const { roles, loading, getRole, addRole, updateRole } = useRoleManagement()
  const { reassignRoleName } = useUserManagement()
  const existing = roleId ? getRole(roleId) : null
  const isEdit = Boolean(roleId)
  const locked = Boolean(existing?.protected)
  const [values, setValues] = useState(() => (existing ? valuesFromRole(existing) : emptyValues()))
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (existing) setValues(valuesFromRole(existing))
  }, [existing])
  const roleCode = existing?.id ?? nextRoleCode(roles)
  const selectedCount = countPermissions(values.permissions)
  const permissionTotal = totalPermissionSlots()
  const allSelected = permissionTotal > 0 && selectedCount === permissionTotal

  function updateField(field, value) {
    const nextValue = field === 'name' ? personName(value) : value
    setValues((current) => ({ ...current, [field]: nextValue }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function togglePermission(groupKey, action) {
    if (locked) return
    setValues((current) => {
      const selected = new Set(current.permissions[groupKey] || [])
      if (selected.has(action)) selected.delete(action)
      else selected.add(action)
      return {
        ...current,
        permissions: { ...current.permissions, [groupKey]: [...selected] },
      }
    })
  }

  function toggleAll(checked) {
    if (locked) return
    setValues((current) => ({
      ...current,
      permissions: Object.fromEntries(permissionGroups.map((group) => [
        group.key,
        checked ? [...group.actions] : [],
      ])),
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nameTaken = roles.some((role) => (
      role.id !== existing?.id && role.name.toLowerCase() === values.name.trim().toLowerCase()
    ))
    const nextErrors = validateRole(values, { nameTaken })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      if (isEdit && existing) {
        const nextName = values.name.trim()
        await updateRole(existing.id, values)
        if (!existing.system) await reassignRoleName(existing.name, nextName)
        showToast(`${existing.system ? existing.name : nextName} was updated.`)
        navigate(`/admin/roles/${existing.id}`)
        return
      }

      const created = await addRole(values)
      showToast(`${created.name} was added. Assign users from this role or from Add User.`)
      navigate(`/admin/roles/${created.id}`)
    } catch (error) {
      showToast(error?.response?.data?.message || 'Unable to save this role.', 'error')
    }
  }

  if (loading && isEdit && !existing) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-body text-muted">Loading role...</p>
      </section>
    )
  }

  if (isEdit && !existing) {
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

  const backTo = isEdit ? `/admin/roles/${existing.id}` : '/admin/roles'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
            Administration
            <span className="px-1.5">/</span>
            Role Management
            <span className="px-1.5">/</span>
            <span className="text-primary">{isEdit ? 'Edit Role' : 'Create Role'}</span>
          </p>
          <h1 className="mt-2 text-main-heading font-semibold text-body-text">
            {isEdit ? 'Edit Role' : 'Create New Role'}
          </h1>
          <p className="mt-1 max-w-2xl text-body leading-6 text-muted">
            Define role details and assign module access permissions.
          </p>
        </div>
        <Button variant="secondary" icon={<ArrowLeft />} onClick={() => navigate(backTo)}>
          Back to Roles
        </Button>
      </div>

      <form id="role-form" className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <section className="rounded-[12px] border border-divider bg-white">
          <div className="flex items-center gap-2 border-b border-divider px-4 py-3 sm:px-5">
            <span className="inline-flex size-8 items-center justify-center rounded-[8px] bg-primary-light text-primary">
              <Hash aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </span>
            <h2 className="text-section-heading font-semibold text-body-text">Basic Role Details</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-2">
            <InputField
              id="role-name"
              label="Role Name"
              value={values.name}
              onChange={(value) => updateField('name', value)}
              placeholder="Triage Coordinator"
              required
              disabled={Boolean(existing?.system)}
              error={errors.name}
            />
            <InputField
              id="role-code"
              label="Role Code (ID)"
              value={roleCode}
              icon={<Hash />}
              readOnly
              disabled
              required
            />
            <Textarea
              id="role-description"
              className="lg:col-span-2"
              label="Role Description"
              value={values.description}
              onChange={(value) => updateField('description', value)}
              placeholder="Coordinates rapid patient triage at admission, updates preliminary vital summaries, and oversees scheduling adjustments."
              required
              rows={3}
              resize="none"
              maxLength={DESCRIPTION_LIMIT}
              showCount
              error={errors.description}
            />
          </div>
        </section>

        <section className="overflow-hidden rounded-[12px] border border-divider bg-white">
          <div className="flex flex-col gap-3 border-b border-divider px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-8 items-center justify-center rounded-[8px] bg-primary-light text-primary">
                <Shield aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </span>
              <div>
                <h2 className="text-section-heading font-semibold text-body-text">Permissions</h2>
                <p className="text-label text-muted">{selectedCount} selected</p>
              </div>
            </div>
            <Checkbox
              label="Select All"
              checked={allSelected}
              indeterminate={!allSelected && selectedCount > 0}
              disabled={locked}
              onChange={toggleAll}
            />
          </div>

          {locked && (
            <div className="flex gap-3 border-b border-divider bg-primary-light px-4 py-3 sm:px-5">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-label leading-5 text-primary-dark">
                Clinic Administrator is a protected system role. Its name and permissions stay locked.
              </p>
            </div>
          )}

          <PermissionMatrix
            permissions={values.permissions}
            locked={locked}
            onToggle={togglePermission}
          />
        </section>
      </form>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={() => navigate(backTo)}>Cancel</Button>
        <Button type="submit" form="role-form" icon={<Check />}>
          {isEdit ? 'Save Role' : 'Create Role'}
        </Button>
      </div>
    </div>
  )
}

function RoleForm() {
  const { roleId } = useParams()
  return <RoleFormFields key={roleId ?? 'new'} />
}

export default RoleForm
