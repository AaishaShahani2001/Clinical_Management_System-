import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../../services/api.js'
import { UserManagementContext } from './userManagementContext.js'

function readError(error, fallback) {
  return error?.response?.data?.message || fallback
}

export function UserManagementProvider({ children }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refreshUsers = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.get('/users')
      setUsers(response.data?.data?.users || [])
      setError('')
    } catch (err) {
      setError(readError(err, 'Unable to load users.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUsers()
  }, [refreshUsers])

  const getUser = useCallback(
    (id) => users.find((user) => user.id === id) ?? null,
    [users],
  )

  const addUser = useCallback(async (draft) => {
    const response = await api.post('/users', draft)
    const record = response.data?.data?.user
    await refreshUsers()
    return record
  }, [refreshUsers])

  const updateUser = useCallback(async (id, changes) => {
    const response = await api.put(`/users/${id}`, changes)
    await refreshUsers()
    return response.data?.data?.user
  }, [refreshUsers])

  const setUserStatus = useCallback(async (id, status) => {
    await api.patch(`/users/${id}/status`, { status })
    await refreshUsers()
  }, [refreshUsers])

  const assignUsersToRole = useCallback(async (userIds, roleName) => {
    await Promise.all(userIds.map((id) => api.patch(`/users/${id}/role`, { role: roleName })))
    await refreshUsers()
  }, [refreshUsers])

  const reassignRoleName = useCallback(async () => {
    await refreshUsers()
  }, [refreshUsers])

  const deleteUser = useCallback(async (id) => {
    await api.delete(`/users/${id}`)
    await refreshUsers()
  }, [refreshUsers])

  const value = useMemo(() => ({
    users,
    loading,
    error,
    refreshUsers,
    getUser,
    addUser,
    updateUser,
    setUserStatus,
    assignUsersToRole,
    reassignRoleName,
    deleteUser,
  }), [users, loading, error, refreshUsers, getUser, addUser, updateUser, setUserStatus, assignUsersToRole, reassignRoleName, deleteUser])

  return (
    <UserManagementContext.Provider value={value}>
      {children}
    </UserManagementContext.Provider>
  )
}
