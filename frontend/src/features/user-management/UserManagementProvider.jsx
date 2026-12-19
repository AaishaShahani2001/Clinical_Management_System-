import { useCallback, useEffect, useMemo, useState } from 'react'
import { initialUsers } from './mockUsers.js'
import { UserManagementContext } from './userManagementContext.js'

const USERS_KEY = 'cc_user_directory'

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function cloneUsers(users) {
  return users.map((user) => ({ ...user }))
}

function readStoredUsers() {
  try {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const users = parsed.filter((user) => user && user.id)
    return users.length > 0 ? users : null
  } catch {
    return null
  }
}

function persistUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users))
  } catch {
    // The in-memory directory still updates when storage is unavailable.
  }
}

function nextUserId(users) {
  const max = users.reduce((highest, user) => {
    const number = Number(String(user.id).replace(/\D/g, ''))
    return Number.isFinite(number) ? Math.max(highest, number) : highest
  }, 1000)

  return `USR-${max + 1}`
}

export function UserManagementProvider({ children }) {
  const [users, setUsers] = useState(() => cloneUsers(readStoredUsers() || initialUsers))

  useEffect(() => {
    persistUsers(users)
  }, [users])

  const getUser = useCallback(
    (id) => users.find((user) => user.id === id) ?? null,
    [users],
  )

  const addUser = useCallback((draft) => {
    const record = {
      id: nextUserId(users),
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      role: draft.role,
      status: draft.status,
      department: draft.department?.trim() || '',
      designation: draft.designation?.trim() || '',
      licenseId: draft.licenseId?.trim() || '',
      photo: draft.photo || '',
      lastLogin: '—',
      createdAt: todayISO(),
    }

    setUsers((current) => [record, ...current])
    return record
  }, [users])

  const updateUser = useCallback((id, changes) => {
    setUsers((current) => current.map((user) => (
      user.id === id
        ? {
            ...user,
            ...changes,
            name: changes.name?.trim() ?? user.name,
            email: changes.email?.trim() ?? user.email,
            phone: changes.phone?.trim() ?? user.phone,
            department: changes.department?.trim() ?? user.department,
            designation: changes.designation?.trim() ?? user.designation,
            licenseId: changes.licenseId?.trim() ?? user.licenseId,
            photo: changes.photo ?? user.photo,
          }
        : user
    )))
  }, [])

  const setUserStatus = useCallback((id, status) => {
    setUsers((current) => current.map((user) => (
      user.id === id ? { ...user, status } : user
    )))
  }, [])

  const assignUsersToRole = useCallback((userIds, roleName) => {
    const ids = new Set(userIds)
    setUsers((current) => current.map((user) => (
      ids.has(user.id) ? { ...user, role: roleName } : user
    )))
  }, [])

  const reassignRoleName = useCallback((previousName, nextName) => {
    if (!previousName || !nextName || previousName === nextName) return
    setUsers((current) => current.map((user) => (
      user.role === previousName ? { ...user, role: nextName } : user
    )))
  }, [])

  const deleteUser = useCallback((id) => {
    setUsers((current) => current.filter((user) => user.id !== id))
  }, [])

  const value = useMemo(() => ({
    users,
    getUser,
    addUser,
    updateUser,
    setUserStatus,
    assignUsersToRole,
    reassignRoleName,
    deleteUser,
  }), [users, getUser, addUser, updateUser, setUserStatus, assignUsersToRole, reassignRoleName, deleteUser])

  return (
    <UserManagementContext.Provider value={value}>
      {children}
    </UserManagementContext.Provider>
  )
}
