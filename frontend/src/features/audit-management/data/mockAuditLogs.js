function isoDaysAgo(days) {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export const AUDIT_STATUSES = {
  SUCCESS: 'successful',
  FAILED: 'failed',
  WARNING: 'warning',
}

export const auditStatusOptions = [
  { value: AUDIT_STATUSES.SUCCESS, label: 'Successful' },
  { value: AUDIT_STATUSES.WARNING, label: 'Warnings' },
  { value: AUDIT_STATUSES.FAILED, label: 'Failed' },
]

export const mockAuditLogs = [
  {
    id: 'ACT-2026-90214',
    actor: 'Dr. Sarah Jenkins',
    actorId: 'USR-1001',
    role: 'Clinic Administrator',
    action: 'Updated role permissions',
    module: 'Role Management',
    resource: 'ROL-003',
    description: 'Updated the Receptionist permission set for front desk, patients, and appointments.',
    date: isoDaysAgo(0),
    time: '10:42 AM',
    ip: '10.24.110.45',
    status: AUDIT_STATUSES.SUCCESS,
  },
  {
    id: 'ACT-2026-90208',
    actor: 'Dr. Sarah Jenkins',
    actorId: 'USR-1001',
    role: 'Clinic Administrator',
    action: 'Viewed patient profile',
    module: 'Patient Management',
    resource: 'PAT-2026-0142',
    description: 'Opened the directory profile for Nethmi Jayasuriya.',
    date: isoDaysAgo(0),
    time: '09:30 AM',
    ip: '10.24.110.45',
    status: AUDIT_STATUSES.SUCCESS,
  },
  {
    id: 'ACT-2026-90196',
    actor: 'Dr. Sarah Jenkins',
    actorId: 'USR-1001',
    role: 'Clinic Administrator',
    action: 'Deactivated user account',
    module: 'User Management',
    resource: 'USR-1006',
    description: 'Set Chaminda Bandara to inactive in the staff directory.',
    date: isoDaysAgo(0),
    time: '08:44 AM',
    ip: '10.24.110.45',
    status: AUDIT_STATUSES.SUCCESS,
  },
  {
    id: 'ACT-2026-90188',
    actor: 'Unknown terminal',
    actorId: '',
    role: 'Unauthenticated',
    action: 'Failed sign-in attempt',
    module: 'Authentication',
    resource: 'AUTH-SES-991',
    description: 'Sign-in failed for an unrecognized admin username.',
    date: isoDaysAgo(0),
    time: '07:15 AM',
    ip: '10.24.110.88',
    status: AUDIT_STATUSES.FAILED,
  },
  {
    id: 'ACT-2026-90170',
    actor: 'Dilani Alwis',
    actorId: 'USR-1003',
    role: 'Receptionist',
    action: 'Viewed patient profile',
    module: 'Patient Management',
    resource: 'PAT-2025-0097',
    description: 'Opened the directory profile for Sanduni Rajapaksa from the front desk.',
    date: isoDaysAgo(1),
    time: '04:10 PM',
    ip: '10.24.110.22',
    status: AUDIT_STATUSES.SUCCESS,
  },
  {
    id: 'ACT-2026-90164',
    actor: 'Dr. Sarah Jenkins',
    actorId: 'USR-1001',
    role: 'Clinic Administrator',
    action: 'Assigned role',
    module: 'Role Management',
    resource: 'ROL-002',
    description: 'Confirmed Dr. Kasun Perera remains assigned to the Doctor role.',
    date: isoDaysAgo(1),
    time: '03:30 PM',
    ip: '10.24.110.45',
    status: AUDIT_STATUSES.SUCCESS,
  },
  {
    id: 'ACT-2026-90151',
    actor: 'Dilani Alwis',
    actorId: 'USR-1003',
    role: 'Receptionist',
    action: 'Attempted audit export',
    module: 'Audit Logs',
    resource: 'EXP-4402',
    description: 'Export was stopped because the Receptionist role cannot download the audit trail.',
    date: isoDaysAgo(1),
    time: '02:05 PM',
    ip: '10.24.110.22',
    status: AUDIT_STATUSES.WARNING,
  },
  {
    id: 'ACT-2026-90140',
    actor: 'Dr. Kasun Perera',
    actorId: 'USR-1002',
    role: 'Doctor',
    action: 'Viewed patient profile',
    module: 'Patient Management',
    resource: 'PAT-2025-0081',
    description: 'Opened the directory profile for Chamari Rathnayake.',
    date: isoDaysAgo(2),
    time: '11:18 AM',
    ip: '10.24.110.31',
    status: AUDIT_STATUSES.SUCCESS,
  },
  {
    id: 'ACT-2026-90133',
    actor: 'Dr. Sarah Jenkins',
    actorId: 'USR-1001',
    role: 'Clinic Administrator',
    action: 'Updated clinic settings',
    module: 'Clinic Settings',
    resource: 'SET-014',
    description: 'Saved the clinic display name used on the admin portal.',
    date: isoDaysAgo(2),
    time: '09:05 AM',
    ip: '10.24.110.45',
    status: AUDIT_STATUSES.SUCCESS,
  },
  {
    id: 'ACT-2026-90120',
    actor: 'Unknown terminal',
    actorId: '',
    role: 'Unauthenticated',
    action: 'Failed sign-in attempt',
    module: 'Authentication',
    resource: 'AUTH-SES-974',
    description: 'Repeated sign-in attempts used an incorrect password.',
    date: isoDaysAgo(3),
    time: '06:40 PM',
    ip: '10.8.14.19',
    status: AUDIT_STATUSES.FAILED,
  },
  {
    id: 'ACT-2026-90112',
    actor: 'Dr. Sarah Jenkins',
    actorId: 'USR-1001',
    role: 'Clinic Administrator',
    action: 'Exported user directory',
    module: 'User Management',
    resource: 'EXP-4388',
    description: 'Downloaded the current staff directory as a CSV file.',
    date: isoDaysAgo(4),
    time: '01:22 PM',
    ip: '10.24.110.45',
    status: AUDIT_STATUSES.SUCCESS,
  },
  {
    id: 'ACT-2026-90104',
    actor: 'Dr. Kasun Perera',
    actorId: 'USR-1002',
    role: 'Doctor',
    action: 'Viewed role details',
    module: 'Role Management',
    resource: 'ROL-002',
    description: 'Reviewed the Doctor role permission summary.',
    date: isoDaysAgo(6),
    time: '10:00 AM',
    ip: '10.24.110.31',
    status: AUDIT_STATUSES.SUCCESS,
  },
]

export function formatAuditDate(value) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)
  const diff = Math.round((today.getTime() - target.getTime()) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatAuditFullDate(value) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
