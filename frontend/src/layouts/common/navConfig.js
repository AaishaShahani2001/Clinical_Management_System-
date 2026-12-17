import { CalendarDays, ClipboardList, FolderOpen, History, LayoutDashboard, ListChecks, Pill, Stethoscope, User, Building2 } from 'lucide-react'

export const navByRole = {
  doctor: [
    { to: '/doctor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/doctor/appointments', label: 'My Appointments', icon: CalendarDays },
    { to: '/doctor/consultations', label: 'Consultations', icon: Stethoscope },
    { to: '/doctor/consultation-history', label: 'Consultation History', icon: History },
    { to: '/doctor/medical-records', label: 'Medical Records', icon: FolderOpen },
    { to: '/doctor/prescriptions', label: 'Prescriptions', icon: Pill },
    { to: '/doctor/rx-history', label: 'Rx History', icon: ListChecks },
  ],
  patient: [
    { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/patient/profile', label: 'My Profile', icon: User },
    { to: '/patient/medical-record', label: 'Medical Record', icon: FolderOpen },
    { to: '/patient/consultations', label: 'Consultations', icon: Stethoscope },
    { to: '/patient/prescriptions', label: 'Prescriptions', icon: Pill },
  ],
  receptionist: [
    { to: '/reception', label: 'Reception Desk', icon: Building2 },
    { to: '/reception/appointments', label: 'All Appointments', icon: ClipboardList },
  ],
}
