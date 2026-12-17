import { ClipboardList, FolderOpen, House, Pill, User } from 'lucide-react'
import AppShell from '../common/AppShell.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'

const patientNav = [
  { label: 'Dashboard', to: '/patient/dashboard', icon: House },
  { label: 'My Profile', to: '/patient/profile', icon: User },
  { label: 'Medical Record', to: '/patient/medical-record', icon: FolderOpen },
  { label: 'Consultations', to: '/patient/consultations', icon: ClipboardList },
  { label: 'Prescriptions', to: '/patient/prescriptions', icon: Pill },
]

export default function PatientLayout() {
  const { user } = useAuth()
  const { patientNotifications, patientNotifier } = useClinic()
  return (
    <AppShell
      navItems={patientNav}
      subtitle={`Patient ID ${user.patientId ?? '—'}`}
      notifications={user.patientId === 'P-1042' ? patientNotifications : []}
      notifier={patientNotifier}
    />
  )
}
