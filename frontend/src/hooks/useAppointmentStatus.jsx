import { useState } from 'react'
import { CancelModal } from '../components/project-specific/AppointmentActions.jsx'
import { apptAction, withCancel, withStatus } from '../features/other-modules/appointmentStatus.js'
import { saveData } from '../features/other-modules/clinicData.js'
import { showToast } from '../utils/showToast.jsx'

/**
 * Changes appointment statuses on a page that keeps `appointments` in state.
 * Returns setStatus(appointment, next) and the cancel popup to render (null when closed).
 */
export default function useAppointmentStatus(appointments, setAppointments) {
  const [cancelling, setCancelling] = useState(null)

  function save(id, change) {
    const list = appointments.map((item) => (item.id === id ? change(item) : item))
    saveData('appointments', list)
    setAppointments(list)
  }

  function setStatus(appointment, next) {
    if (next === 'Cancelled') {
      setCancelling(appointment) // a reason is needed first
      return
    }
    save(appointment.id, (item) => withStatus(item, next))
    showToast(`${appointment.patientName}'s appointment ${apptAction(appointment, next).done}`)
  }

  const cancelModal = cancelling && (
    <CancelModal
      appt={cancelling}
      onClose={() => setCancelling(null)}
      onConfirm={(reason, notes) => {
        save(cancelling.id, (item) => withCancel(item, reason, notes))
        showToast(`${cancelling.patientName}'s appointment was cancelled`)
        setCancelling(null)
      }}
    />
  )

  return { setStatus, cancelModal }
}
