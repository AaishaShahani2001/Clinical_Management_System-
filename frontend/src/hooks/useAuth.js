import { getAdminSession } from '../features/authentication/adminSession.js'

export default function useAuth() {
  const user = getAdminSession()

  return { user }
}
