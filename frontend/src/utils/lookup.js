export const patientOf = (db, id) => db.patients.find((p) => p.id === id)
export const doctorOf = (db, id) => db.doctors.find((d) => d.id === id)
export const pname = (db, id) => patientOf(db, id)?.name ?? 'Unknown patient'
export const dshort = (db, id) => doctorOf(db, id)?.short ?? 'Doctor'
export const diagnosisOf = (db, c) => db.diagnoses.find((d) => d.id === c?.diagnosisId)
export const rxOfConsultation = (db, cid) => db.prescriptions.find((r) => r.consultationId === cid)
export function weekdayIndex(iso) { const [y, m, d] = iso.split('-').map(Number); return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7 } // Mon=0
export function sortAppt(a, b) { return (a.date + a.time).localeCompare(b.date + b.time) }
