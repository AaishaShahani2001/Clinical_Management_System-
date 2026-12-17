import { createRoot } from 'react-dom/client'
import { ToastContainer, toast } from 'react-toastify'

let mounted = false

/* The container is added to the page on first use, so messages stay visible when the route changes. */
function mountContainer() {
  if (mounted) return
  mounted = true
  const host = document.createElement('div')
  document.body.appendChild(host)
  createRoot(host).render(<ToastContainer position="bottom-right" autoClose={3500} />)
}

export function showToast(message, type = 'success') {
  mountContainer()
  toast(message, { type })
}

/** For buttons whose screen is built in Sprint 2. */
export function sprint2() {
  showToast('This screen is part of Sprint 2.', 'info')
}
