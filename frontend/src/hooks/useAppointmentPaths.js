import { useLocation } from 'react-router-dom'

/** Appointment page addresses for the portal (admin or receptionist) the user is in. */
export default function useAppointmentPaths() {
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/admin')
  const list = isAdmin ? '/admin/appointments' : '/receptionist/appointments'

  return {
    isAdmin,
    list,
    book: `${list}/new`,
    schedule: `${list}/schedule`,
    reschedule: (id) => `${list}/${encodeURIComponent(id)}/reschedule`,
    details: (id) => `${list}/${encodeURIComponent(id)}`,
  }
}
