import { useContext } from 'react'
import { UserManagementContext } from './userManagementContext.js'

export function useUserManagement() {
  const value = useContext(UserManagementContext)
  if (!value) {
    throw new Error('useUserManagement must be used within UserManagementProvider')
  }
  return value
}
