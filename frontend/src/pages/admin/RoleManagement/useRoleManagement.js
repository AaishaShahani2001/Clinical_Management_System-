import { useContext } from 'react'
import { RoleManagementContext } from './roleManagementContext.js'

export function useRoleManagement() {
  const value = useContext(RoleManagementContext)
  if (!value) {
    throw new Error('useRoleManagement must be used within RoleManagementProvider')
  }
  return value
}
