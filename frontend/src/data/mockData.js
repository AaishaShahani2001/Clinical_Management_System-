// Demo data used until the real clinical API is connected.
export const TODAY_LABEL = 'Wed, 2 Dec 2026'
export const TODAY_SHORT = '02 Dec 2026'

const designed = [
  ['AP-501', 'Kavindu Silva', 'P-1042', '02 Dec', '09:00', 'Follow-up', 'Hypertension review', 'Checked in'],
  ['AP-502', 'Nimali Fernando', 'P-1050', '02 Dec', '09:30', 'New visit', 'Persistent cough', 'Scheduled'],
  ['AP-503', 'Ruwan Jayasuriya', 'P-1033', '02 Dec', '10:15', 'Follow-up', 'Diabetes check', 'Scheduled'],
  ['AP-498', 'Anusha Perera', 'P-1027', '02 Dec', '11:00', 'Review', 'Lab results', 'Completed'],
  ['AP-505', 'Tharindu Bandara', 'P-1061', '02 Dec', '11:45', 'New visit', 'Back pain', 'Scheduled'],
  ['AP-490', 'Dilini Rathnayake', 'P-1019', '01 Dec', '15:00', 'Follow-up', 'Thyroid', 'Cancelled'],
  ['AP-488', 'Sajith Gunawardena', 'P-1008', '01 Dec', '14:20', 'New visit', 'Skin rash', 'No-show'],
]

const extraNames = ['Chamari Wickrama', 'Lakmal Herath', 'Priyanka Jayawardena', 'Hasitha Senanayake', 'Ishara Madushani', 'Roshan Peiris', 'Nadeesha Karunaratne']
const extraReasons = ['Headache', 'Annual check-up', 'Blood pressure check', 'Vaccination', 'Knee pain', 'Fever', 'Allergy review']
const extraTypes = ['New visit', 'Follow-up', 'Review']
const extraStatus = ['Completed', 'Completed', 'Scheduled', 'Cancelled']

export const seedAppointments = [
  ...designed.map(([id, patient, patientId, day, time, type, reason, status]) => ({
    id, patient, patientId, date: `${day} 2026`, time, type, reason, status,
  })),
  ...Array.from({ length: 35 }, (_, i) => {
    const day = 30 - Math.floor(i / 3)
    const month = day > 0 ? 'Nov' : 'Oct'
    return {
      id: `AP-${480 - i}`,
      patient: extraNames[i % extraNames.length],
      patientId: `P-${1100 + i}`,
      date: `${String(day > 0 ? day : 31 + day).padStart(2, '0')} ${month} 2026`,
      time: `${String(9 + (i % 7)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`,
      type: extraTypes[i % 3],
      reason: extraReasons[i % extraReasons.length],
      status: extraStatus[i % extraStatus.length],
    }
  }),
]

export const patientProfiles = {
  'P-1042': { name: 'Kavindu Silva', age: 34, gender: 'Male', bloodGroup: 'O+', phone: '+94 77 123 4567', allergies: 'Penicillin', conditions: 'Hypertension', notes: 'Patient reports mild headaches' },
  'P-1050': { name: 'Nimali Fernando', age: 29, gender: 'Female', bloodGroup: 'A+', phone: '+94 71 555 0142', allergies: 'None known', conditions: 'None', notes: 'Cough for two weeks' },
  'P-1033': { name: 'Ruwan Jayasuriya', age: 52, gender: 'Male', bloodGroup: 'B+', phone: '+94 76 440 9921', allergies: 'None known', conditions: 'Type 2 diabetes', notes: 'Routine diabetes review' },
  'P-1027': { name: 'Anusha Perera', age: 41, gender: 'Female', bloodGroup: 'AB+', phone: '+94 70 332 1180', allergies: 'Sulfa drugs', conditions: 'Hypothyroidism', notes: 'HbA1c report ready' },
  'P-1061': { name: 'Tharindu Bandara', age: 38, gender: 'Male', bloodGroup: 'O-', phone: '+94 75 218 6604', allergies: 'None known', conditions: 'None', notes: 'Lower back pain for 5 days' },
  'P-1019': { name: 'Dilini Rathnayake', age: 46, gender: 'Female', bloodGroup: 'A-', phone: '+94 77 901 3345', allergies: 'None known', conditions: 'Thyroid disorder', notes: '' },
  'P-1008': { name: 'Sajith Gunawardena', age: 24, gender: 'Male', bloodGroup: 'B-', phone: '+94 72 664 7810', allergies: 'Latex', conditions: 'None', notes: 'Skin rash on forearm' },
}

export const emptyForm = {
  date: '', type: 'New visit', chiefComplaint: '', symptoms: '', vitals: '', findings: '', notes: '',
}

export const emptyDiagnosis = {
  primary: '', icd10: '', type: 'Provisional', severity: 'Mild', status: 'Active', clinicalNotes: '',
  treatment: '', tests: '', advice: '', followUpDate: '', referral: 'None',
}

export const seedConsultations = [
  {
    id: 'CN-3312', appointmentId: 'AP-501', patient: 'Kavindu Silva', patientId: 'P-1042',
    started: '02 Dec · 09:05', status: 'In progress', doctor: 'Dr. N. Perera',
    form: {
      date: '02 Dec 2026 · 09:05', type: 'Follow-up', chiefComplaint: 'Mild headaches for 1 week',
      symptoms: 'Morning headache, no visual changes.', vitals: 'BP 148/92 · HR 78 · Temp 36.7°C',
      findings: 'Fundus normal, no focal deficits.', notes: 'Recheck BP in 4 weeks.',
    },
    diagnosis: {
      primary: 'Essential hypertension', icd10: 'I10', type: 'Confirmed', severity: 'Moderate', status: 'Active',
      clinicalNotes: 'Persistently elevated BP over three visits.', treatment: 'Medication + lifestyle changes',
      tests: 'Lipid profile, ECG', advice: 'Reduce salt, exercise 30 min daily.', followUpDate: '30 Dec 2026', referral: 'None',
    },
    prescription: 'RX-2041',
    history: [
      { status: 'Scheduled', time: '02 Dec · 08:50', by: 'Front desk' },
      { status: 'In progress', time: '02 Dec · 09:05', by: 'Dr. N. Perera' },
    ],
  },
  { id: 'CN-3313', appointmentId: 'AP-502', patient: 'Nimali Fernando', patientId: 'P-1050', started: '02 Dec · 09:30', status: 'Scheduled', doctor: 'Dr. N. Perera', form: { ...emptyForm }, diagnosis: null, history: [{ status: 'Scheduled', time: '02 Dec · 08:55', by: 'Front desk' }] },
  { id: 'CN-3311', appointmentId: 'AP-498', patient: 'Anusha Perera', patientId: 'P-1027', started: '02 Dec · 08:40', status: 'Completed', doctor: 'Dr. N. Perera', form: { ...emptyForm, chiefComplaint: 'Lab results review' }, diagnosis: null, history: [{ status: 'Scheduled', time: '02 Dec · 08:20', by: 'Front desk' }, { status: 'In progress', time: '02 Dec · 08:40', by: 'Dr. N. Perera' }, { status: 'Completed', time: '02 Dec · 09:10', by: 'Dr. N. Perera' }] },
  { id: 'CN-3310', appointmentId: 'AP-497', patient: 'Ruwan Jayasuriya', patientId: 'P-1033', started: '01 Dec · 16:10', status: 'Notes pending', doctor: 'Dr. N. Perera', form: { ...emptyForm, chiefComplaint: 'Diabetes follow-up' }, diagnosis: null, history: [{ status: 'Scheduled', time: '01 Dec · 15:50', by: 'Front desk' }, { status: 'In progress', time: '01 Dec · 16:10', by: 'Dr. N. Perera' }, { status: 'Notes pending', time: '01 Dec · 16:40', by: 'Dr. N. Perera' }] },
  { id: 'CN-3305', appointmentId: 'AP-490', patient: 'Dilini Rathnayake', patientId: 'P-1019', started: '01 Dec · 14:20', status: 'Cancelled', doctor: 'Dr. N. Perera', form: { ...emptyForm }, diagnosis: null, history: [{ status: 'Scheduled', time: '01 Dec · 13:00', by: 'Front desk' }, { status: 'Cancelled', time: '01 Dec · 14:20', by: 'Front desk' }] },
]

// Counts shown on the status-management cards = rows in the table + these offsets (other doctors / earlier today).
export const statusOffsets = { Scheduled: 8, 'In progress': 3, Completed: 30, Cancelled: 1 }

export const seedHistory = [
  { id: 'CN-3190', date: '14 Oct 2026', patient: 'Kavindu Silva', patientId: 'P-1042', complaint: 'Cough, fever 3 days', diagnosis: 'Acute bronchitis (J20)', treatment: 'Amoxicillin 500 mg, rest, fluids', followUp: 'None required', prescription: 'RX-1987', doctor: 'Dr. N. Perera', reason: 'Cough, fever' },
  { id: 'CN-2955', date: '03 Aug 2026', patient: 'Kavindu Silva', patientId: 'P-1042', complaint: 'Fatigue, increased thirst', diagnosis: 'Pre-diabetes (R73.03)', treatment: 'Diet modification, exercise', followUp: '3 months', prescription: 'None', doctor: 'Dr. A. Wijesinghe', reason: 'Fatigue, thirst' },
  { id: 'CN-2710', date: '20 May 2026', patient: 'Kavindu Silva', patientId: 'P-1042', complaint: 'Sneezing, itchy eyes', diagnosis: 'Allergic rhinitis (J30.9)', treatment: 'Cetirizine 10 mg', followUp: 'As needed', prescription: 'RX-1650', doctor: 'Dr. N. Perera', reason: 'Sneezing, itchy eyes' },
  { id: 'CN-3301', date: '01 Dec 2026', patient: 'Nimali Fernando', patientId: 'P-1050', complaint: 'Fever, body aches', diagnosis: 'Viral fever (B34.9)', treatment: 'Paracetamol, fluids, rest', followUp: 'If fever persists', prescription: 'RX-2033', doctor: 'Dr. N. Perera', reason: 'Fever' },
]

export const seedDoctorNotifications = [
  { id: 1, title: 'Patient checked in', text: 'Kavindu Silva is waiting for AP-501', time: '5 min ago', read: false },
  { id: 2, title: 'Lab result received', text: 'Anusha Perera – HbA1c report ready', time: '1 hour ago', read: false },
  { id: 3, title: 'Consultation note pending', text: 'CN-3305 needs diagnosis details', time: 'Yesterday, 4:10 PM', read: false },
  { id: 4, title: 'Prescription issued', text: 'RX-2040 sent to patient portal', time: 'Yesterday, 11:30 AM', read: true },
]

export const seedPatientNotifications = [
  { id: 1, title: 'Appointment confirmed', text: '20 Jan · 10:30 with Dr. Amara Wijesinghe', time: '2 hours ago', read: false },
  { id: 2, title: 'Prescription issued', text: 'RX-2041 is ready in your portal', time: '02 Dec 2026', read: false },
  { id: 3, title: 'Follow-up reminder', text: 'Follow-up with Dr. Perera on 30 Dec', time: '02 Dec 2026', read: false },
]

export const doctorActivities = [
  { title: 'Consultation CN-3312 started', meta: 'Kavindu Silva · 09:05' },
  { title: 'Prescription RX-2041 issued', meta: 'Kavindu Silva · 09:40' },
  { title: 'Lab result reviewed', meta: 'Anusha Perera · 11:10' },
  { title: 'Appointment AP-490 cancelled', meta: 'Dilini Rathnayake · Yesterday' },
]

export const weeklyConsultations = [
  { day: 'Mon', value: 8 }, { day: 'Tue', value: 12 }, { day: 'Wed', value: 10 }, { day: 'Thu', value: 14 },
  { day: 'Fri', value: 9 }, { day: 'Sat', value: 5 }, { day: 'Sun', value: 2 },
]

export const patientData = {
  'P-1042': {
    upcoming: [
      { date: '30 Dec · 09:00', doctor: 'Dr. Nimal Perera', type: 'Follow-up', status: 'Scheduled' },
      { date: '20 Jan · 10:30', doctor: 'Dr. Amara Wijesinghe', type: 'Check-up', status: 'Confirmed' },
    ],
    prescriptions: [
      { name: 'Amlodipine 5 mg', detail: 'Once daily · 30 days' },
      { name: 'Losartan 50 mg', detail: 'Once daily · 30 days' },
    ],
    medicalRecords: 12,
    consultationsCount: 4,
    bpTrend: [
      { month: 'Jul', value: 162 }, { month: 'Aug', value: 159 }, { month: 'Sep', value: 156 },
      { month: 'Oct', value: 153 }, { month: 'Nov', value: 149 }, { month: 'Dec', value: 145 },
    ],
    health: [
      { label: 'Medication adherence', value: 92, color: 'bg-success' },
      { label: 'Follow-ups attended', value: 75, color: 'bg-primary' },
      { label: 'Goal: BP below 130', value: 40, color: 'bg-warning' },
    ],
    activities: [
      { title: 'Prescription RX-2041 issued', meta: '02 Dec 2026 · Dr. Perera' },
      { title: 'Diagnosis recorded: Hypertension', meta: '02 Dec 2026' },
      { title: 'Appointment booked for 30 Dec', meta: '28 Nov 2026' },
    ],
  },
}
