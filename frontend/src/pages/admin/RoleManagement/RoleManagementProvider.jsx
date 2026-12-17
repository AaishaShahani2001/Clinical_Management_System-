import { useCallback, useMemo, useState } from 'react'
import { initialRoles } from './mockRoles.js'
import { RoleManagementContext } from './roleManagementContext.js'

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function cloneRole(role) {
  return {
    ...role,
    permissions: Object.fromEntries(
      Object.entries(role.permissions).map(([key, actions]) => [key, [...actions]]),
    ),
  }
}

function nextRoleId(roles) {
  const max = roles.reduce((highest, role) => {
    const number = Number(String(role.id).replace(/\D/g, ''))
    return Number.isFinite(number) ? Math.max(highest, number) : highest
  }, 0)
  return `ROL-${String(max + 1).padStart(3, '0')}`
}

export function RoleManagementProvider({ children }) {
  const [roles, setRoles] = useState(() => initialRoles.map(cloneRole))

  const getRole = useCallback(
    (id) => roles.find((role) => role.id === id) ?? null,
    [roles],
  )

  const addRole = useCallback((draft) => {
    const record = {
      id: nextRoleId(roles),
      key: 'custom',
      name: draft.name.trim(),
      description: draft.description.trim(),
      system: false,
      protected: false,
      status: draft.status,
      assignedUsers: 0,
      createdAt: todayISO(),
      permissions: Object.fromEntries(
        Object.entries(draft.permissions).map(([key, actions]) => [key, [...actions]]),
      ),
    }
    setRoles((current) => [record, ...current])
    return record
  }, [roles])

  const updateRole = useCallback((id, changes) => {
    setRoles((current) => current.map((role) => {
      if (role.id !== id) return role
      const permissions = changes.permissions
        ? Object.fromEntries(Object.entries(changes.permissions).map(([key, actions]) => [key, [...actions]]))
        : role.permissions
      return {
        ...role,
        ...changes,
        name: role.system ? role.name : (changes.name?.trim() ?? role.name),
        description: changes.description?.trim() ?? role.description,
        status: role.protected ? role.status : (changes.status ?? role.status),
        permissions: role.protected ? role.permissions : permissions,
        system: role.system,
        protected: role.protected,
      }
    }))
  }, [])

  const setRoleStatus = useCallback((id, status) => {
    setRoles((current) => current.map((role) => (
      role.id === id && !role.protected ? { ...role, status } : role
    )))
  }, [])

  const deleteRole = useCallback((id) => {
    setRoles((current) => current.filter((role) => role.id !== id || role.system))
  }, [])

  const value = useMemo(() => ({
    roles,
    getRole,
    addRole,
    updateRole,
    setRoleStatus,
    deleteRole,
  }), [roles, getRole, addRole, updateRole, setRoleStatus, deleteRole])

  return (
    <RoleManagementContext.Provider value={value}>
      {children}
    </RoleManagementContext.Provider>
  )
}
