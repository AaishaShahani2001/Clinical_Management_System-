import { CalendarDays, ClipboardList, FolderOpen, History, House, Pill, ScrollText } from 'lucide-react'
import AppShell from '../common/AppShell.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'

const doctorNav = [
  { label: 'Dashboard', to: '/doctor/dashboard', icon: House },
  { label: 'My Appointments', to: '/doctor/appointments', icon: CalendarDays },
  { label: 'Consultations', to: '/doctor/consultations', icon: ClipboardList },
  { label: 'Consultation History', to: '/doctor/history', icon: History },
  { label: 'Medical Records', to: '/doctor/medical-records', icon: FolderOpen },
  { label: 'Prescriptions', to: '/doctor/prescriptions', icon: Pill },
  { label: 'Rx History', to: '/doctor/rx-history', icon: ScrollText },
]

export default function DoctorLayout() {
  const { doctorNotifications, doctorNotifier } = useClinic()
  return <AppShell navItems={doctorNav} subtitle="General Physician" notifications={doctorNotifications} notifier={doctorNotifier} />
}
