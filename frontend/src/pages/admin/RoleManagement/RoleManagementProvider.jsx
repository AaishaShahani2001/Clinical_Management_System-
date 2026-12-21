import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../../../services/api.js'
import { RoleManagementContext } from './roleManagementContext.js'

function readError(error, fallback) {
  return error?.response?.data?.message || fallback
}

export function RoleManagementProvider({ children }) {
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refreshRoles = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.get('/roles')
      setRoles(response.data?.data?.roles || [])
      setError('')
    } catch (err) {
      setError(readError(err, 'Unable to load roles.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshRoles()
  }, [refreshRoles])

  const getRole = useCallback(
    (id) => roles.find((role) => role.id === id) ?? null,
    [roles],
  )

  const addRole = useCallback(async (draft) => {
    const response = await api.post('/roles', draft)
    const record = response.data?.data?.role
    if (draft.permissions && record?.id) {
      await api.put(`/roles/${record.id}/permissions`, { permissions: draft.permissions })
    }
    await refreshRoles()
    return record
  }, [refreshRoles])

  const updateRole = useCallback(async (id, changes) => {
    await api.put(`/roles/${id}`, {
      name: changes.name,
      description: changes.description,
      status: changes.status,
    })
    if (changes.permissions) {
      await api.put(`/roles/${id}/permissions`, { permissions: changes.permissions })
    }
    await refreshRoles()
  }, [refreshRoles])

  const setRoleStatus = useCallback(async (id, status) => {
    await api.put(`/roles/${id}`, { status })
    await refreshRoles()
  }, [refreshRoles])

  const deleteRole = useCallback(async (id) => {
    await api.delete(`/roles/${id}`)
    await refreshRoles()
  }, [refreshRoles])

  const value = useMemo(() => ({
    roles,
    loading,
    error,
    refreshRoles,
    getRole,
    addRole,
    updateRole,
    setRoleStatus,
    deleteRole,
  }), [roles, loading, error, refreshRoles, getRole, addRole, updateRole, setRoleStatus, deleteRole])

  return (
    <RoleManagementContext.Provider value={value}>
      {children}
    </RoleManagementContext.Provider>
  )
}
