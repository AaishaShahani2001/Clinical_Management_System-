// Mock "database" saved in localStorage so the whole system works without a backend.
// Later you can replace these functions with real API calls (see services/api.js).
export const TODAY = '2026-12-02' // demo "today" (matches the Figma screens)
const KEY = 'curaclinic_db_v1'

const doctors = [
  { id: 'D-1', name: 'Dr. Nimal Perera', short: 'Dr. N. Perera', specialty: 'General Physician' },
  { id: 'D-2', name: 'Dr. Amara Wijesinghe', short: 'Dr. A. Wijesinghe', specialty: 'Endocrinologist' },
]

const seed = () => ({
  users: [
    { id: 'U-1', role: 'doctor', name: 'Dr. Nimal Perera', email: 'dr.perera@gmail.com, password: 'Doctor@12345', doctorId: 'D-1', specialty: 'General Physician' },
    { id: 'U-2', role: 'patient', name: 'Kavindu Silva', email: 'patient@gmai.com', password: 'Patient@12345', patientId: 'P-1042' },
    { id: 'U-3', role: 'receptionist', name: 'Sanduni Fernando', email: 'reception@gmail.com', password: 'Reception@12345' },
  ],
  doctors,
  patients: [
    { id: 'P-1042', name: 'Kavindu Silva', age: 34, gender: 'Male', blood: 'O+', phone: '+94 77 123 4567', email: 'kavindu@curaclinic.org', allergies: 'Penicillin', conditions: 'Hypertension', health: { adherence: 92, followups: 75, bpGoal: 40 }, bpTrend: [{ l: 'Jul', v: 152 }, { l: 'Aug', v: 150 }, { l: 'Sep', v: 147 }, { l: 'Oct', v: 145 }, { l: 'Nov', v: 141 }] },
    { id: 'P-1043', name: 'Nimali Fernando', age: 29, gender: 'Female', blood: 'A+', phone: '+94 71 555 0142', allergies: 'None', conditions: 'None', bpTrend: [] },
    { id: 'P-1044', name: 'Ruwan Jayasuriya', age: 52, gender: 'Male', blood: 'B+', phone: '+94 76 222 9081', allergies: 'None', conditions: 'Type 2 diabetes', bpTrend: [] },
    { id: 'P-1045', name: 'Anusha Perera', age: 45, gender: 'Female', blood: 'AB+', phone: '+94 70 884 1120', allergies: 'Sulfa drugs', conditions: 'Hypothyroidism', bpTrend: [] },
    { id: 'P-1046', name: 'Tharindu Bandara', age: 38, gender: 'Male', blood: 'O-', phone: '+94 75 301 6677', allergies: 'None', conditions: 'None', bpTrend: [] },
    { id: 'P-1047', name: 'Dilini Rathnayake', age: 41, gender: 'Female', blood: 'A-', phone: '+94 77 640 3321', allergies: 'None', conditions: 'Thyroid disorder', bpTrend: [] },
    { id: 'P-1048', name: 'Sajith Gunawardena', age: 26, gender: 'Male', blood: 'B-', phone: '+94 72 118 4509', allergies: 'Latex', conditions: 'None', bpTrend: [] },
  ],
  appointments: [
    { id: 'AP-501', patientId: 'P-1042', doctorId: 'D-1', date: '2026-12-02', time: '09:00', type: 'Follow-up', reason: 'Hypertension review', status: 'Checked in', notes: 'Patient reports mild headaches' },
    { id: 'AP-502', patientId: 'P-1043', doctorId: 'D-1', date: '2026-12-02', time: '09:30', type: 'New visit', reason: 'Persistent cough', status: 'Scheduled', notes: '' },
    { id: 'AP-503', patientId: 'P-1044', doctorId: 'D-1', date: '2026-12-02', time: '10:15', type: 'Follow-up', reason: 'Diabetes check', status: 'Scheduled', notes: '' },
    { id: 'AP-498', patientId: 'P-1045', doctorId: 'D-1', date: '2026-12-02', time: '11:00', type: 'Review', reason: 'Lab results', status: 'Completed', notes: '' },
    { id: 'AP-505', patientId: 'P-1046', doctorId: 'D-1', date: '2026-12-02', time: '11:45', type: 'New visit', reason: 'Back pain', status: 'Scheduled', notes: '' },
    { id: 'AP-490', patientId: 'P-1047', doctorId: 'D-1', date: '2026-12-01', time: '15:00', type: 'Follow-up', reason: 'Thyroid', status: 'Cancelled', notes: '' },
    { id: 'AP-488', patientId: 'P-1048', doctorId: 'D-1', date: '2026-12-01', time: '14:20', type: 'New visit', reason: 'Skin rash', status: 'No-show', notes: '' },
    { id: 'AP-510', patientId: 'P-1042', doctorId: 'D-1', date: '2026-12-30', time: '09:00', type: 'Follow-up', reason: 'BP recheck', status: 'Scheduled', notes: '' },
    { id: 'AP-511', patientId: 'P-1042', doctorId: 'D-2', date: '2027-01-20', time: '10:30', type: 'Check-up', reason: 'Routine check-up', status: 'Confirmed', notes: '' },
  ],
  consultations: [
    { id: 'CN-3313', appointmentId: 'AP-502', patientId: 'P-1043', doctorId: 'D-1', date: '2026-12-02', time: '09:30', type: 'New visit', complaint: 'Persistent cough', symptoms: '', vitals: '', findings: '', notes: '', status: 'Scheduled', diagnosisId: null, history: [{ status: 'Scheduled', at: '02 Dec · 08:55', by: 'Front desk' }] },
    { id: 'CN-3311', appointmentId: 'AP-498', patientId: 'P-1045', doctorId: 'D-1', date: '2026-12-02', time: '08:40', type: 'Review', complaint: 'Lab results review', symptoms: 'Fatigue', vitals: 'BP 120/80 · HR 72 · Temp 36.6°C', findings: 'No abnormal findings.', notes: 'Continue current dose.', status: 'Completed', diagnosisId: 'DX-3311', history: [{ status: 'Scheduled', at: '02 Dec · 08:20', by: 'Front desk' }, { status: 'In progress', at: '02 Dec · 08:40', by: 'Dr. N. Perera' }, { status: 'Completed', at: '02 Dec · 08:58', by: 'Dr. N. Perera' }] },
    { id: 'CN-3310', appointmentId: null, patientId: 'P-1044', doctorId: 'D-1', date: '2026-12-01', time: '16:10', type: 'Follow-up', complaint: 'Diabetes follow-up', symptoms: 'Increased thirst', vitals: 'BP 130/84 · HR 80 · Temp 36.8°C', findings: '', notes: '', status: 'Notes pending', diagnosisId: null, history: [{ status: 'Scheduled', at: '01 Dec · 15:50', by: 'Front desk' }, { status: 'In progress', at: '01 Dec · 16:10', by: 'Dr. N. Perera' }, { status: 'Notes pending', at: '01 Dec · 16:30', by: 'Dr. N. Perera' }] },
    { id: 'CN-3305', appointmentId: 'AP-490', patientId: 'P-1047', doctorId: 'D-1', date: '2026-12-01', time: '14:20', type: 'Follow-up', complaint: 'Thyroid', symptoms: '', vitals: '', findings: '', notes: '', status: 'Cancelled', diagnosisId: null, history: [{ status: 'Scheduled', at: '01 Dec · 13:00', by: 'Front desk' }, { status: 'Cancelled', at: '01 Dec · 14:10', by: 'Front desk' }] },
    { id: 'CN-3301', appointmentId: null, patientId: 'P-1043', doctorId: 'D-1', date: '2026-12-01', time: '10:00', type: 'New visit', complaint: 'Fever', symptoms: 'Fever 2 days', vitals: 'BP 118/76 · HR 88 · Temp 38.4°C', findings: 'Throat mildly red.', notes: 'Rest and fluids.', status: 'Completed', diagnosisId: 'DX-3301', history: [{ status: 'Completed', at: '01 Dec · 10:30', by: 'Dr. N. Perera' }] },
    { id: 'CN-3190', appointmentId: null, patientId: 'P-1042', doctorId: 'D-1', date: '2026-10-14', time: '10:00', type: 'New visit', complaint: 'Cough, fever 3 days', symptoms: 'Cough, fever', vitals: 'BP 124/80 · HR 90 · Temp 38.1°C', findings: 'Chest crackles.', notes: '', status: 'Completed', diagnosisId: 'DX-3190', history: [{ status: 'Completed', at: '14 Oct · 10:40', by: 'Dr. N. Perera' }] },
    { id: 'CN-2955', appointmentId: null, patientId: 'P-1042', doctorId: 'D-2', date: '2026-08-03', time: '11:00', type: 'New visit', complaint: 'Fatigue, thirst', symptoms: 'Fatigue, thirst', vitals: 'BP 138/88 · HR 76 · Temp 36.7°C', findings: '', notes: '', status: 'Completed', diagnosisId: 'DX-2955', history: [{ status: 'Completed', at: '03 Aug · 11:30', by: 'Dr. A. Wijesinghe' }] },
    { id: 'CN-2710', appointmentId: null, patientId: 'P-1042', doctorId: 'D-1', date: '2026-05-20', time: '09:30', type: 'New visit', complaint: 'Sneezing, itchy eyes', symptoms: 'Sneezing, itchy eyes', vitals: '', findings: '', notes: '', status: 'Completed', diagnosisId: 'DX-2710', history: [{ status: 'Completed', at: '20 May · 10:00', by: 'Dr. N. Perera' }] },
  ],
  diagnoses: [
    { id: 'DX-3311', consultationId: 'CN-3311', patientId: 'P-1045', primary: 'Hypothyroidism (stable)', icd: 'E03.9', type: 'Confirmed', severity: 'Mild', status: 'Active', notes: '', treatment: 'Continue medication', tests: 'TSH', advice: 'Regular follow-up', followUp: '', referral: 'None' },
    { id: 'DX-3301', consultationId: 'CN-3301', patientId: 'P-1043', primary: 'Viral fever', icd: 'B34.9', type: 'Confirmed', severity: 'Mild', status: 'Resolved', notes: '', treatment: 'Rest, fluids, paracetamol', tests: '', advice: 'Return if fever persists', followUp: '', referral: 'None' },
    { id: 'DX-3190', consultationId: 'CN-3190', patientId: 'P-1042', primary: 'Acute bronchitis', icd: 'J20', type: 'Confirmed', severity: 'Mild', status: 'Resolved', notes: '', treatment: 'Amoxicillin 500 mg, rest, fluids', tests: '', advice: '', followUp: '', referral: 'None' },
    { id: 'DX-2955', consultationId: 'CN-2955', patientId: 'P-1042', primary: 'Pre-diabetes', icd: 'R73.03', type: 'Confirmed', severity: 'Mild', status: 'Active', notes: '', treatment: 'Diet and exercise', tests: 'HbA1c', advice: 'Reduce sugar intake', followUp: '', referral: 'None' },
    { id: 'DX-2710', consultationId: 'CN-2710', patientId: 'P-1042', primary: 'Allergic rhinitis', icd: 'J30.9', type: 'Confirmed', severity: 'Mild', status: 'Resolved', notes: '', treatment: 'Antihistamine', tests: '', advice: '', followUp: '', referral: 'None' },
  ],
  prescriptions: [
    { id: 'RX-1987', patientId: 'P-1042', doctorId: 'D-1', consultationId: 'CN-3190', medicine: 'Amoxicillin 500 mg', frequency: 'Three times daily', duration: '7 days', date: '2026-10-14', status: 'Completed' },
    { id: 'RX-2040', patientId: 'P-1045', doctorId: 'D-1', consultationId: 'CN-3311', medicine: 'Levothyroxine 50 mcg', frequency: 'Once daily', duration: '30 days', date: '2026-12-01', status: 'Active' },
    { id: 'RX-2041', patientId: 'P-1042', doctorId: 'D-1', consultationId: null, medicine: 'Amlodipine 5 mg', frequency: 'Once daily', duration: '30 days', date: '2026-12-02', status: 'Active' },
    { id: 'RX-2042', patientId: 'P-1042', doctorId: 'D-1', consultationId: null, medicine: 'Losartan 50 mg', frequency: 'Once daily', duration: '30 days', date: '2026-12-02', status: 'Active' },
  ],
  notifications: [
    { id: 'N-1', forId: 'D-1', title: 'Patient checked in', text: 'Kavindu Silva is waiting for AP-501', time: '5 min ago', read: false },
    { id: 'N-2', forId: 'D-1', title: 'Lab result received', text: 'Anusha Perera – HbA1c report ready', time: '1 hour ago', read: false },
    { id: 'N-3', forId: 'D-1', title: 'Consultation note pending', text: 'CN-3310 needs diagnosis details', time: 'Yesterday, 4:10 PM', read: false },
    { id: 'N-4', forId: 'D-1', title: 'Prescription issued', text: 'RX-2040 sent to patient portal', time: 'Yesterday, 11:30 AM', read: true },
    { id: 'N-5', forId: 'P-1042', title: 'Appointment booked', text: 'Your follow-up on 30 Dec at 09:00 is scheduled', time: '28 Nov 2026', read: false },
    { id: 'N-6', forId: 'P-1042', title: 'Prescription issued', text: 'RX-2041 Amlodipine 5 mg', time: '02 Dec 2026', read: false },
    { id: 'N-7', forId: 'P-1042', title: 'Diagnosis recorded', text: 'Hypertension recorded by Dr. Perera', time: '02 Dec 2026', read: false },
  ],
  activities: [
    { id: 'A-1', forIds: ['D-1'], text: 'Lab result reviewed', sub: 'Anusha Perera · 11:10' },
    { id: 'A-2', forIds: ['D-1'], text: 'Appointment AP-490 cancelled', sub: 'Dilini Rathnayake · Yesterday' },
    { id: 'A-3', forIds: ['P-1042'], text: 'Appointment booked for 30 Dec', sub: '28 Nov 2026' },
  ],
  counters: { cn: 3312, ap: 520, rx: 2043, dx: 3312, user: 10, patient: 1049 },
})

let db = null
const listeners = new Set()

function load() {
  if (db) return db
  try {
    const raw = localStorage.getItem(KEY)
    db = raw ? JSON.parse(raw) : seed()
  } catch {
    db = seed()
  }
  return db
}

export function getDb() { return load() }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }

export function update(mutator) {
  const next = structuredClone(load())
  mutator(next)
  db = next
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* storage full or blocked */ }
  listeners.forEach((fn) => fn())
}

export function resetDb() {
  db = seed()
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignore */ }
  listeners.forEach((fn) => fn())
}

export function nextId(d, kind, prefix, exists) {
  let n = d.counters[kind]
  while (exists(`${prefix}-${n}`)) n += 1
  d.counters[kind] = n + 1
  return `${prefix}-${n}`
}
