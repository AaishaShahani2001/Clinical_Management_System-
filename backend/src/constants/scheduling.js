export const SLOT_OPTIONS = [10, 15, 20, 30, 45, 60]

export const MAX_BOOKING_DAYS = 60

export const DAY_ORDER = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

export const DAY_TO_DB = {
  mon: 'MON',
  tue: 'TUE',
  wed: 'WED',
  thu: 'THU',
  fri: 'FRI',
  sat: 'SAT',
  sun: 'SUN',
  monday: 'MON',
  tuesday: 'TUE',
  wednesday: 'WED',
  thursday: 'THU',
  friday: 'FRI',
  saturday: 'SAT',
  sunday: 'SUN',
  MON: 'MON',
  TUE: 'TUE',
  WED: 'WED',
  THU: 'THU',
  FRI: 'FRI',
  SAT: 'SAT',
  SUN: 'SUN',
}

export const DAY_TO_CLIENT = {
  MON: 'mon',
  TUE: 'tue',
  WED: 'wed',
  THU: 'thu',
  FRI: 'fri',
  SAT: 'sat',
  SUN: 'sun',
}

export const DOCTOR_TITLE_TO_DB = {
  'Dr.': 'DR',
  Dr: 'DR',
  DR: 'DR',
  'Prof.': 'PROF',
  Prof: 'PROF',
  PROF: 'PROF',
}

export const DOCTOR_TITLE_TO_CLIENT = {
  DR: 'Dr.',
  PROF: 'Prof.',
}

export const DOCTOR_STATUS_TO_DB = {
  Active: 'ACTIVE',
  active: 'ACTIVE',
  ACTIVE: 'ACTIVE',
  'On Leave': 'ON_LEAVE',
  'on-leave': 'ON_LEAVE',
  on_leave: 'ON_LEAVE',
  ON_LEAVE: 'ON_LEAVE',
  Inactive: 'INACTIVE',
  inactive: 'INACTIVE',
  INACTIVE: 'INACTIVE',
}

export const DOCTOR_STATUS_TO_CLIENT = {
  ACTIVE: 'Active',
  ON_LEAVE: 'On Leave',
  INACTIVE: 'Inactive',
}

export const GENDER_TO_DB = {
  Male: 'MALE',
  Female: 'FEMALE',
  Other: 'OTHER',
  Intersex: 'INTERSEX',
  'Non-binary': 'NON_BINARY',
  'Prefer not to say': 'PREFER_NOT_TO_SAY',
  MALE: 'MALE',
  FEMALE: 'FEMALE',
  OTHER: 'OTHER',
  INTERSEX: 'INTERSEX',
  NON_BINARY: 'NON_BINARY',
  PREFER_NOT_TO_SAY: 'PREFER_NOT_TO_SAY',
}

export const GENDER_TO_CLIENT = {
  MALE: 'Male',
  FEMALE: 'Female',
  OTHER: 'Other',
  INTERSEX: 'Intersex',
  NON_BINARY: 'Non-binary',
  PREFER_NOT_TO_SAY: 'Prefer not to say',
}

export const APPOINTMENT_STATUS_TO_DB = {
  Scheduled: 'SCHEDULED',
  scheduled: 'SCHEDULED',
  SCHEDULED: 'SCHEDULED',
  Confirmed: 'CONFIRMED',
  confirmed: 'CONFIRMED',
  CONFIRMED: 'CONFIRMED',
  'Checked In': 'CHECKED_IN',
  'Checked in': 'CHECKED_IN',
  'checked-in': 'CHECKED_IN',
  checked_in: 'CHECKED_IN',
  CHECKED_IN: 'CHECKED_IN',
  Completed: 'COMPLETED',
  completed: 'COMPLETED',
  COMPLETED: 'COMPLETED',
  Cancelled: 'CANCELLED',
  cancelled: 'CANCELLED',
  CANCELLED: 'CANCELLED',
  'No Show': 'NO_SHOW',
  'no-show': 'NO_SHOW',
  no_show: 'NO_SHOW',
  NO_SHOW: 'NO_SHOW',
}

export const APPOINTMENT_STATUS_TO_CLIENT = {
  SCHEDULED: 'Scheduled',
  CONFIRMED: 'Confirmed',
  CHECKED_IN: 'Checked In',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No Show',
}

export const APPOINTMENT_TYPE_TO_DB = {
  Consultation: 'CONSULTATION',
  consultation: 'CONSULTATION',
  CONSULTATION: 'CONSULTATION',
  'Follow-up': 'FOLLOW_UP',
  'follow-up': 'FOLLOW_UP',
  follow_up: 'FOLLOW_UP',
  FOLLOW_UP: 'FOLLOW_UP',
  'Check-up': 'CHECK_UP',
  'check-up': 'CHECK_UP',
  check_up: 'CHECK_UP',
  CHECK_UP: 'CHECK_UP',
  'Report Review': 'REPORT_REVIEW',
  'report-review': 'REPORT_REVIEW',
  report_review: 'REPORT_REVIEW',
  REPORT_REVIEW: 'REPORT_REVIEW',
}

export const APPOINTMENT_TYPE_TO_CLIENT = {
  CONSULTATION: 'Consultation',
  FOLLOW_UP: 'Follow-up',
  CHECK_UP: 'Check-up',
  REPORT_REVIEW: 'Report Review',
}

export const APPOINTMENT_CHANNEL_TO_DB = {
  'Walk-in': 'WALK_IN',
  'walk-in': 'WALK_IN',
  walk_in: 'WALK_IN',
  WALK_IN: 'WALK_IN',
  Phone: 'PHONE',
  phone: 'PHONE',
  PHONE: 'PHONE',
  Online: 'ONLINE',
  online: 'ONLINE',
  ONLINE: 'ONLINE',
}

export const APPOINTMENT_CHANNEL_TO_CLIENT = {
  WALK_IN: 'Walk-in',
  PHONE: 'Phone',
  ONLINE: 'Online',
}

export const ACTIVE_APPOINTMENT_STATUSES = ['SCHEDULED', 'CONFIRMED', 'CHECKED_IN']

export function defaultScheduleDays() {
  return [
    { dayOfWeek: 'MON', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'TUE', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'WED', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'THU', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'FRI', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'SAT', isWorking: true, startTime: '09:00', endTime: '13:00', breakStart: null, breakEnd: null },
    { dayOfWeek: 'SUN', isWorking: false, startTime: null, endTime: null, breakStart: null, breakEnd: null },
  ]
}
