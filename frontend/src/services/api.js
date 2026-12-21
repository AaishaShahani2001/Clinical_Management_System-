import axios from 'axios'
import { getAuthSession } from '../features/authentication/authSession.js'
import { getAdminSession } from '../features/authentication/adminSession.js'
import { getPortalSession } from '../features/authentication/portalSession.js'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const session = getAuthSession() || getPortalSession() || getAdminSession()
  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`
  }
  return config
})

export default api
