const SESSION_KEY = 'cms-admin-session-dev'

function readStore(store) {
  try {
    const raw = store.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function getAdminSession() {
  return readStore(localStorage) || readStore(sessionStorage)
}

export function saveAdminSession(session, remember) {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
  const store = remember ? localStorage : sessionStorage
  store.setItem(SESSION_KEY, JSON.stringify(session))
}

export function signOutAdmin() {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
}

export function getAdminReturnPath(state) {
  const from = state?.from
  const pathname = typeof from?.pathname === 'string' ? from.pathname : ''
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/')
  const isLogin = pathname === '/admin/login' || pathname.startsWith('/admin/login/')

  if (!isAdminPage || isLogin) return '/admin'

  return `${pathname}${from.search || ''}${from.hash || ''}`
}
