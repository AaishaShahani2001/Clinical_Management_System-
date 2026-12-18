export const PATIENT_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
}

export const patientStatusOptions = [
  { value: PATIENT_STATUSES.ACTIVE, label: 'Active' },
  { value: PATIENT_STATUSES.INACTIVE, label: 'Inactive' },
]

export const mockPatients = [
  {
    id: 'PAT-2026-0142',
    name: 'Nethmi Jayasuriya',
    email: 'n.jayasuriya@mail.com',
    phone: '+94 77 412 8890',
    gender: 'Female',
    dateOfBirth: '1990-04-18',
    bloodGroup: 'A+',
    address: '42 Flower Road, Colombo 07',
    emergencyName: 'Lakmal Jayasuriya',
    emergencyPhone: '+94 71 220 1184',
    emergencyRelationship: 'Spouse',
    status: PATIENT_STATUSES.ACTIVE,
    registeredAt: '2026-12-04',
  },
  {
    id: 'PAT-2026-0138',
    name: 'Ruwan Wickramasinghe',
    email: 'r.wickramasinghe@mail.com',
    phone: '+94 76 330 2211',
    gender: 'Male',
    dateOfBirth: '1982-11-02',
    bloodGroup: 'O+',
    address: '18 Galle Road, Dehiwala',
    emergencyName: 'Ishani Wickramasinghe',
    emergencyPhone: '+94 77 901 3340',
    emergencyRelationship: 'Spouse',
    status: PATIENT_STATUSES.ACTIVE,
    registeredAt: '2026-12-11',
  },
  {
    id: 'PAT-2025-0097',
    name: 'Sanduni Rajapaksa',
    email: 's.rajapaksa@mail.com',
    phone: '+94 71 890 3412',
    gender: 'Female',
    dateOfBirth: '1996-07-23',
    bloodGroup: 'B+',
    address: '9 Temple Lane, Kandy',
    emergencyName: 'Malini Rajapaksa',
    emergencyPhone: '+94 81 222 4501',
    emergencyRelationship: 'Mother',
    status: PATIENT_STATUSES.ACTIVE,
    registeredAt: '2025-10-24',
  },
  {
    id: 'PAT-2025-0088',
    name: 'Mahesh Senanayake',
    email: 'm.senanayake@mail.com',
    phone: '+94 70 456 1203',
    gender: 'Male',
    dateOfBirth: '1974-01-30',
    bloodGroup: 'AB+',
    address: '55 Horton Place, Colombo 07',
    emergencyName: 'Dilani Senanayake',
    emergencyPhone: '+94 77 654 9088',
    emergencyRelationship: 'Spouse',
    status: PATIENT_STATUSES.INACTIVE,
    registeredAt: '2025-10-20',
  },
  {
    id: 'PAT-2025-0081',
    name: 'Chamari Rathnayake',
    email: 'c.rathnayake@mail.com',
    phone: '+94 75 218 6674',
    gender: 'Female',
    dateOfBirth: '1988-09-14',
    bloodGroup: 'A-',
    address: '12 Beach Road, Negombo',
    emergencyName: 'Kasun Rathnayake',
    emergencyPhone: '+94 76 441 2290',
    emergencyRelationship: 'Brother',
    status: PATIENT_STATUSES.ACTIVE,
    registeredAt: '2025-09-18',
  },
  {
    id: 'PAT-2025-0074',
    name: 'Suresh Gunasekara',
    email: 's.gunasekara@mail.com',
    phone: '+94 72 109 5530',
    gender: 'Male',
    dateOfBirth: '1999-03-08',
    bloodGroup: 'O-',
    address: '27 Hospital Road, Galle',
    emergencyName: 'Nadeesha Gunasekara',
    emergencyPhone: '+94 91 224 7781',
    emergencyRelationship: 'Sister',
    status: PATIENT_STATUSES.INACTIVE,
    registeredAt: '2025-08-02',
  },
  {
    id: 'PAT-2025-0066',
    name: 'Dilki Perera',
    email: 'd.perera@mail.com',
    phone: '+94 77 560 2148',
    gender: 'Female',
    dateOfBirth: '2001-12-19',
    bloodGroup: 'B-',
    address: '4 Lake Drive, Battaramulla',
    emergencyName: 'Anoma Perera',
    emergencyPhone: '+94 71 333 9021',
    emergencyRelationship: 'Mother',
    status: PATIENT_STATUSES.ACTIVE,
    registeredAt: '2025-06-15',
  },
  {
    id: 'PAT-2025-0052',
    name: 'Ishara Silva',
    email: 'i.silva@mail.com',
    phone: '+94 76 778 4412',
    gender: 'Male',
    dateOfBirth: '1968-05-27',
    bloodGroup: 'A+',
    address: '81 Main Street, Kurunegala',
    emergencyName: 'Priyantha Silva',
    emergencyPhone: '+94 37 222 1180',
    emergencyRelationship: 'Spouse',
    status: PATIENT_STATUSES.ACTIVE,
    registeredAt: '2025-03-09',
  },
]

const profileExtras = {
  'PAT-2026-0142': {
    pronouns: 'She/Her',
    coverage: 'Insured',
    alternatePhone: '+94 11 267 4410',
    nationalId: '199012345678',
    city: 'Colombo 07',
    postalCode: '00700',
    contactPreference: 'SMS & Email',
    consent: 'Confirmed',
    registeredTime: '09:10 AM',
    registeredBy: 'Front desk',
    lastVisitAt: '2026-12-12',
    lastVisitType: 'Registration review',
    allergies: [{ name: 'Penicillin', level: 'High' }],
    conditions: ['Mild asthma'],
    warning: 'Do not administer penicillin. A rescue inhaler is noted on the directory record.',
    consultCount: 2,
    prescriptionCount: 1,
    visits: [
      { id: 'APT-3011', clinician: 'Dr. Kasun Perera', specialty: 'Cardiology', at: '2026-12-12', status: 'completed' },
    ],
  },
  'PAT-2026-0138': {
    pronouns: 'He/Him',
    coverage: 'Insured',
    alternatePhone: '+94 11 271 2200',
    nationalId: '198211223344',
    city: 'Dehiwala',
    postalCode: '10350',
    contactPreference: 'Phone',
    consent: 'Confirmed',
    registeredTime: '08:40 AM',
    registeredBy: 'Front desk',
    lastVisitAt: '2026-12-11',
    lastVisitType: 'New registration',
    allergies: [],
    conditions: [],
    warning: '',
    visits: [],
  },
  'PAT-2025-0097': {
    pronouns: 'She/Her',
    coverage: 'Insured',
    alternatePhone: '+94 81 223 1102',
    nationalId: '199678901234',
    city: 'Kandy',
    postalCode: '20000',
    contactPreference: 'SMS & Email',
    consent: 'Confirmed',
    registeredTime: '10:15 AM',
    registeredBy: 'Front desk',
    lastVisitAt: '2025-11-02',
    lastVisitType: 'Follow-up',
    allergies: [{ name: 'Latex', level: 'Mild' }],
    conditions: ['Seasonal allergic rhinitis'],
    warning: '',
    visits: [
      { id: 'APT-2840', clinician: 'Dr. Elena Rostova', specialty: 'Neurology', at: '2025-11-02', status: 'completed' },
    ],
  },
  'PAT-2025-0088': {
    pronouns: 'He/Him',
    coverage: 'Self-pay',
    alternatePhone: '+94 11 269 3301',
    nationalId: '197401998877',
    city: 'Colombo 07',
    postalCode: '00700',
    contactPreference: 'Phone',
    consent: 'Confirmed',
    registeredTime: '02:05 PM',
    registeredBy: 'Front desk',
    lastVisitAt: '2025-10-22',
    lastVisitType: 'Registration',
    allergies: [],
    conditions: [],
    warning: '',
    visits: [
      { id: 'APT-2794', clinician: 'Dr. Kasun Perera', specialty: 'Cardiology', at: '2025-10-22', status: 'completed' },
    ],
  },
  'PAT-2025-0081': {
    pronouns: 'She/Her',
    coverage: 'Insured',
    alternatePhone: '+94 31 222 9081',
    nationalId: '198809445566',
    city: 'Negombo',
    postalCode: '11500',
    contactPreference: 'SMS & Email',
    consent: 'Confirmed',
    registeredTime: '11:20 AM',
    registeredBy: 'Front desk',
    lastVisitAt: '2025-10-01',
    lastVisitType: 'Checkup',
    allergies: [],
    conditions: [],
    warning: '',
    visits: [
      { id: 'APT-2702', clinician: 'Dr. Kasun Perera', specialty: 'Cardiology', at: '2025-10-01', status: 'completed' },
    ],
  },
  'PAT-2025-0074': {
    pronouns: 'He/Him',
    coverage: 'Self-pay',
    alternatePhone: '+94 91 223 4410',
    nationalId: '199903112233',
    city: 'Galle',
    postalCode: '80000',
    contactPreference: 'Phone',
    consent: 'Pending',
    registeredTime: '09:50 AM',
    registeredBy: 'Front desk',
    lastVisitAt: '2025-08-02',
    lastVisitType: 'Registration',
    allergies: [],
    conditions: [],
    warning: '',
    visits: [],
  },
  'PAT-2025-0066': {
    pronouns: 'She/Her',
    coverage: 'Insured',
    alternatePhone: '+94 11 287 6601',
    nationalId: '200112667788',
    city: 'Battaramulla',
    postalCode: '10120',
    contactPreference: 'SMS & Email',
    consent: 'Confirmed',
    registeredTime: '01:30 PM',
    registeredBy: 'Front desk',
    lastVisitAt: '2025-07-19',
    lastVisitType: 'Checkup',
    allergies: [],
    conditions: [],
    warning: '',
    visits: [
      { id: 'APT-2518', clinician: 'Dr. Elena Rostova', specialty: 'Neurology', at: '2025-07-19', status: 'completed' },
    ],
  },
  'PAT-2025-0052': {
    pronouns: 'He/Him',
    coverage: 'Insured',
    alternatePhone: '+94 37 223 0091',
    nationalId: '196805334455',
    city: 'Kurunegala',
    postalCode: '60000',
    contactPreference: 'Phone',
    consent: 'Confirmed',
    registeredTime: '08:20 AM',
    registeredBy: 'Front desk',
    lastVisitAt: '2025-04-16',
    lastVisitType: 'Checkup',
    allergies: [{ name: 'Aspirin', level: 'Mild' }],
    conditions: [],
    warning: '',
    visits: [
      { id: 'APT-2406', clinician: 'Dr. Kasun Perera', specialty: 'Cardiology', at: '2025-04-16', status: 'completed' },
    ],
  },
}

export function withProfile(patient) {
  return {
    pronouns: patient.gender === 'Female' ? 'She/Her' : 'He/Him',
    coverage: 'Insured',
    alternatePhone: '',
    nationalId: '',
    city: '',
    postalCode: '',
    contactPreference: 'Phone',
    consent: 'Confirmed',
    registeredTime: '',
    registeredBy: 'Front desk',
    lastVisitAt: '',
    lastVisitType: '',
    allergies: [],
    conditions: [],
    warning: '',
    visits: [],
    consultCount: 0,
    prescriptionCount: 0,
    ...profileExtras[patient.id],
    ...patient,
  }
}

export function patientAge(dateOfBirth, today = new Date()) {
  const dob = new Date(`${dateOfBirth}T00:00:00`)
  if (Number.isNaN(dob.getTime())) return null
  let age = today.getFullYear() - dob.getFullYear()
  const month = today.getMonth() - dob.getMonth()
  if (month < 0 || (month === 0 && today.getDate() < dob.getDate())) age -= 1
  return age
}

export function formatPatientDate(value) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function patientInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

const DIRECTORY_KEY = 'cc_patient_directory'

function readStoredDirectory() {
  try {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(DIRECTORY_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return parsed.filter((patient) => patient && patient.id)
  } catch {
    return null
  }
}

let directory = readStoredDirectory() || mockPatients.map((patient) => ({ ...patient }))
const directoryListeners = new Set()

function emitDirectory() {
  directoryListeners.forEach((listener) => listener())
}

function persistDirectory() {
  try {
    localStorage.setItem(DIRECTORY_KEY, JSON.stringify(directory))
  } catch {
    // The in-memory list still updates when storage is unavailable.
  }
}

export function subscribePatients(listener) {
  directoryListeners.add(listener)
  return () => directoryListeners.delete(listener)
}

export function getPatientDirectory() {
  return directory
}

export function addPatientRecord(patient) {
  directory = [patient, ...directory.filter((item) => item.id !== patient.id)]
  persistDirectory()
  emitDirectory()
}

export function updatePatientRecord(id, changes) {
  directory = directory.map((patient) => (patient.id === id ? { ...patient, ...changes } : patient))
  persistDirectory()
  emitDirectory()
}

export function removePatientRecord(id) {
  directory = directory.filter((patient) => patient.id !== id)
  persistDirectory()
  emitDirectory()
}

export function isNewPatient(patient, today = new Date()) {
  const registered = new Date(`${patient.registeredAt}T00:00:00`)
  if (Number.isNaN(registered.getTime())) return false
  return registered.getFullYear() === today.getFullYear() && registered.getMonth() === today.getMonth()
}
