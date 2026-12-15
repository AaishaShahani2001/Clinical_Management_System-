const SESSION_KEY = 'cms-portal-session-dev'

function readStore(store) {
  try {
    const raw = store.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function getPortalSession() {
  return readStore(localStorage) || readStore(sessionStorage)
}

export function savePortalSession(session, remember) {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
  const store = remember ? localStorage : sessionStorage
  store.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearPortalSession() {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
}
