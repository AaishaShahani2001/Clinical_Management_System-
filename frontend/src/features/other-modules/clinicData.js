/* Clinic demo seed data and localStorage persistence helpers.
   All keys are namespaced with "cc_<key>". */

import { addDays, dayKey, fromMinutes, todayISO, toMinutes } from '../../utils/format.js'
import { seedBilling } from './billing.js'

/* Clinic branch shown on the dashboard and front desk. */
export const CLINIC = { branch: 'Colombo 07 Center', unit: 'Ward Place • OPD' }

export const APPOINTMENT_STATUSES = ['Scheduled', 'Confirmed', 'Checked In', 'Completed', 'Cancelled', 'No Show']
export const APPOINTMENT_TYPES = ['Consultation', 'Follow-up', 'Check-up', 'Report Review']
/* Doctor status → preset of the common StatusBadge. */
export const DOCTOR_BADGE = { Active: 'active', 'On Leave': 'on-leave', Inactive: 'inactive' }

/* A doctor's default week: Mon–Fri 9–5 with a lunch break, Saturday morning. */
export function defaultSchedule() {
  const day = (on, start = '09:00', end = '17:00', breakStart = '12:30', breakEnd = '13:30') => ({
    on,
    start,
    end,
    breakStart,
    breakEnd,
  })
  return {
    slotMinutes: 15,
    week: {
      mon: day(true),
      tue: day(true),
      wed: day(true),
      thu: day(true),
      fri: day(true),
      sat: day(true, '09:00', '13:00', '', ''),
      sun: day(false),
    },
    leaves: [],
  }
}

/* Start times (in minutes) of a day's slots, skipping the break. */
export function scheduleSlots(day, slotMinutes) {
  if (!day || !day.on || !day.start || !day.end) return []
  const s = toMinutes(day.start)
  const e = toMinutes(day.end)
  const bs = day.breakStart && day.breakEnd ? toMinutes(day.breakStart) : null
  const be = bs !== null ? toMinutes(day.breakEnd) : null
  const out = []
  for (let t = s; t + slotMinutes <= e; t += slotMinutes) {
    if (bs !== null && t < be && t + slotMinutes > bs) continue
    out.push(t)
  }
  return out
}

const SEED = {
  specializations: [
    {
      id: 'SPC-001',
      name: 'Cardiology',
      code: 'CARD',
      description: 'Heart and blood vessel conditions',
      status: 'Active',
    },
    {
      id: 'SPC-002',
      name: 'Dermatology',
      code: 'DERM',
      description: 'Skin, hair and nail conditions',
      status: 'Active',
    },
    { id: 'SPC-003', name: 'ENT', code: 'ENT', description: 'Ear, nose and throat care', status: 'Active' },
    {
      id: 'SPC-004',
      name: 'General Medicine',
      code: 'GEN',
      description: 'Diagnosis and treatment of common adult illnesses',
      status: 'Active',
    },
    {
      id: 'SPC-005',
      name: 'Gynecology & Obstetrics',
      code: 'OBGYN',
      description: "Women's health, pregnancy and childbirth",
      status: 'Active',
    },
    {
      id: 'SPC-006',
      name: 'Neurology',
      code: 'NEUR',
      description: 'Brain, spinal cord and nerve disorders',
      status: 'Active',
    },
    { id: 'SPC-007', name: 'Orthopedics', code: 'ORTH', description: 'Bones, joints and muscles', status: 'Active' },
    {
      id: 'SPC-008',
      name: 'Pediatrics',
      code: 'PED',
      description: 'Medical care for infants, children and teens',
      status: 'Active',
    },
    {
      id: 'SPC-009',
      name: 'Psychiatry',
      code: 'PSY',
      description: 'Mental health and behavioural disorders',
      status: 'Inactive',
    },
  ],
  doctors: [
    {
      id: 'DOC-0001',
      title: 'Dr.',
      fullName: 'Nimal Perera',
      gender: 'Male',
      nic: '197812345678',
      specialization: 'Cardiology',
      qualification: 'MBBS, MD (Cardiology)',
      slmcNo: '18452',
      experience: 18,
      fee: 3500,
      room: 'Room 12',
      phone: '0771234567',
      email: 'nimal.perera@curaclinic.lk',
      address: 'Colombo 07',
      status: 'Active',
      bio: 'Consultant cardiologist with a focus on preventive heart care.',
      photo: '',
    },
    {
      id: 'DOC-0002',
      title: 'Dr.',
      fullName: 'Shalini Fernando',
      gender: 'Female',
      nic: '198556781234',
      specialization: 'Pediatrics',
      qualification: 'MBBS, DCH, MD (Paediatrics)',
      slmcNo: '22107',
      experience: 11,
      fee: 2500,
      room: 'Room 4',
      phone: '0712345678',
      email: 'shalini.f@curaclinic.lk',
      address: 'Nugegoda',
      status: 'Active',
      bio: '',
      photo: '',
    },
    {
      id: 'DOC-0003',
      title: 'Prof.',
      fullName: 'Ruwan Jayasinghe',
      gender: 'Male',
      nic: '196923456789',
      specialization: 'Neurology',
      qualification: 'MBBS, MD, FRCP',
      slmcNo: '09876',
      experience: 27,
      fee: 5000,
      room: 'Room 8',
      phone: '0759876543',
      email: 'ruwan.j@curaclinic.lk',
      address: 'Kandy',
      status: 'On Leave',
      bio: '',
      photo: '',
    },
    {
      id: 'DOC-0004',
      title: 'Dr.',
      fullName: 'Anjali Wickramasinghe',
      gender: 'Female',
      nic: '199034567812',
      specialization: 'Dermatology',
      qualification: 'MBBS, MD (Dermatology)',
      slmcNo: '24561',
      experience: 8,
      fee: 3000,
      room: 'Room 6',
      phone: '0763456789',
      email: 'anjali.w@curaclinic.lk',
      address: 'Rajagiriya',
      status: 'Active',
      bio: 'Treats skin, hair and nail conditions for all ages.',
      photo: '',
    },
    {
      id: 'DOC-0005',
      title: 'Dr.',
      fullName: 'Kasun Bandara',
      gender: 'Male',
      nic: '198245678923',
      specialization: 'Orthopedics',
      qualification: 'MBBS, MS (Orthopaedics)',
      slmcNo: '19873',
      experience: 14,
      fee: 4000,
      room: 'Room 10',
      phone: '0784567890',
      email: 'kasun.b@curaclinic.lk',
      address: 'Maharagama',
      status: 'Active',
      bio: '',
      photo: '',
    },
    {
      id: 'DOC-0006',
      title: 'Dr.',
      fullName: 'Dilani Rathnayake',
      gender: 'Female',
      nic: '198656789034',
      specialization: 'Gynecology & Obstetrics',
      qualification: 'MBBS, MD (O&G)',
      slmcNo: '21345',
      experience: 12,
      fee: 3500,
      room: 'Room 3',
      phone: '0705678901',
      email: 'dilani.r@curaclinic.lk',
      address: 'Dehiwala',
      status: 'Active',
      bio: '',
      photo: '',
    },
    {
      id: 'DOC-0007',
      title: 'Dr.',
      fullName: 'Tharindu Senanayake',
      gender: 'Male',
      nic: '199567890145',
      specialization: 'General Medicine',
      qualification: 'MBBS',
      slmcNo: '30112',
      experience: 4,
      fee: 1500,
      room: 'Room 1',
      phone: '0726789012',
      email: 'tharindu.s@curaclinic.lk',
      address: 'Battaramulla',
      status: 'Active',
      bio: '',
      photo: '',
    },
    {
      id: 'DOC-0008',
      title: 'Dr.',
      fullName: 'Malini Gunawardena',
      gender: 'Female',
      nic: '197278901256',
      specialization: 'ENT',
      qualification: 'MBBS, MS (ENT)',
      slmcNo: '16789',
      experience: 20,
      fee: 3000,
      room: 'Room 7',
      phone: '0747890123',
      email: 'malini.g@curaclinic.lk',
      address: 'Moratuwa',
      status: 'Inactive',
      bio: '',
      photo: '',
    },
  ],
}

SEED.schedules = {
  'DOC-0001': defaultSchedule(),
  'DOC-0002': { ...defaultSchedule(), slotMinutes: 20 },
  'DOC-0003': {
    ...defaultSchedule(),
    slotMinutes: 30,
    leaves: [{ id: 'LV-1', from: addDays(todayISO(), -2), to: addDays(todayISO(), 5), reason: 'Annual leave' }],
  },
}

/* Sample appointments from a week ago to 10 days ahead, inside each doctor's working hours. */
SEED.appointments = (function () {
  const patients = [
    ['Kamal Silva', 'Male', 45],
    ['Nadeesha Perera', 'Female', 32],
    ['Sunil Jayawardena', 'Male', 61],
    ['Ishara Madushani', 'Female', 27],
    ['Chamara Dissanayake', 'Male', 38],
    ['Hiruni Senanayake', 'Female', 9],
    ['Pradeep Kumara', 'Male', 52],
    ['Sachini Herath', 'Female', 41],
    ['Ruwan Ekanayake', 'Male', 67],
    ['Tharushi Gamage', 'Female', 24],
    ['Lahiru Wijesinghe', 'Male', 35],
    ['Dinithi Abeysekara', 'Female', 58],
    ['Nuwan Pathirana', 'Male', 29],
    ['Gayani Liyanage', 'Female', 46],
    ['Asela Ranasinghe', 'Male', 72],
    ['Madhavi Kodikara', 'Female', 6],
  ]
  const reasons = {
    Cardiology: ['Chest pain and shortness of breath', 'High blood pressure review', 'ECG report review'],
    Pediatrics: ['Child vaccination review', 'Fever and cough in child', 'Growth and nutrition check'],
    Neurology: ['Frequent headaches', 'Numbness in hands', 'Dizziness and balance problems'],
    Dermatology: ['Skin rash for two weeks', 'Acne treatment follow-up', 'Hair loss'],
    Orthopedics: ['Knee pain when walking', 'Lower back pain', 'Shoulder injury follow-up'],
    'Gynecology & Obstetrics': ['Pregnancy check-up', 'Irregular periods', 'Post-natal review'],
    'General Medicine': ['Fever and cough', 'Review of blood test results', 'Annual health check'],
    ENT: ['Ear pain and blocked nose', 'Sore throat for a week', 'Hearing check'],
  }
  const otherReasons = ['Follow-up after treatment', 'General consultation', 'Report review']

  let r = 11
  const rand = () => {
    r = (r * 9301 + 49297) % 233280
    return r / 233280
  }
  const today = todayISO()
  const now = new Date()
  const nowM = now.getHours() * 60 + now.getMinutes()
  const out = []
  let n = 1

  for (let off = -7; off <= 10; off++) {
    const date = addDays(today, off)
    SEED.doctors
      .filter((d) => d.status === 'Active')
      .forEach((d) => {
        const sch = SEED.schedules[d.id] || defaultSchedule()
        if (sch.leaves.some((l) => date >= l.from && date <= l.to)) return
        const slots = scheduleSlots(sch.week[dayKey(date)], sch.slotMinutes)
        if (!slots.length) return
        const count = 1 + Math.floor(rand() * 3)
        const used = new Set()
        for (let i = 0; i < count; i++) {
          const t = slots[Math.floor(rand() * slots.length)]
          if (used.has(t)) continue
          used.add(t)
          const p = patients[Math.floor(rand() * patients.length)]
          const pIndex = patients.indexOf(p) + 1
          let status
          const x = rand()
          if (off < 0) status = x < 0.78 ? 'Completed' : x < 0.9 ? 'No Show' : 'Cancelled'
          else if (off === 0)
            status =
              t + sch.slotMinutes <= nowM
                ? x < 0.85
                  ? 'Completed'
                  : 'No Show'
                : t <= nowM + 30
                  ? 'Checked In'
                  : x < 0.75
                    ? 'Confirmed'
                    : x < 0.9
                      ? 'Scheduled'
                      : 'Cancelled'
          else if (off <= 2) status = x < 0.5 ? 'Confirmed' : x < 0.9 ? 'Scheduled' : 'Cancelled'
          else status = x < 0.2 ? 'Confirmed' : x < 0.9 ? 'Scheduled' : 'Cancelled'
          // When the booking was made: 1–6 days before, during office hours
          const booked = `${addDays(date, -(1 + Math.floor(rand() * 6)))}T${fromMinutes(8 * 60 + Math.floor(rand() * 40) * 15)}`
          out.push({
            id: `APT-${String(n++).padStart(4, '0')}`,
            patientName: p[0],
            gender: p[1],
            age: p[2],
            patientId: `PAT-2026-${String(pIndex).padStart(4, '0')}`,
            phone: `07${String(10000000 + pIndex * 7654321).slice(-8)}`,
            doctorId: d.id,
            date,
            time: fromMinutes(t),
            duration: sch.slotMinutes,
            type: APPOINTMENT_TYPES[Math.floor(rand() * APPOINTMENT_TYPES.length)],
            reason: ((list) => list[Math.floor(rand() * list.length)])(reasons[d.specialization] || otherReasons),
            status,
            createdAt: booked,
            ...(status === 'Cancelled'
              ? {
                  cancelReason: [
                    'Patient requested cancellation',
                    'Doctor unavailable',
                    'Scheduling conflict',
                    'Patient unwell or admitted',
                  ][Math.floor(rand() * 4)],
                  cancelNotes: '',
                }
              : {}),
          })
        }
      })
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
})()

Object.assign(SEED, seedBilling(SEED))

export function saveData(key, value) {
  localStorage.setItem(`cc_${key}`, JSON.stringify(value))
}

export function loadData(key) {
  const raw = localStorage.getItem(`cc_${key}`)
  let data = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(SEED[key]))
  let changed = !raw
  // Older saved data kept specializations as plain names: turn them into objects.
  if (key === 'specializations' && data.some((s) => typeof s === 'string')) {
    data = data.map((s, i) =>
      typeof s === 'string'
        ? {
            id: `SPC-${String(i + 1).padStart(3, '0')}`,
            name: s,
            code: s
              .replace(/[^A-Za-z]/g, '')
              .slice(0, 4)
              .toUpperCase(),
            description: '',
            status: 'Active',
          }
        : s,
    )
    changed = true
  }
  if (changed) saveData(key, data)
  return data
}

/* Put all the sample data back. Returns false if the user said no. */
export function resetDemoData() {
  if (
    !window.confirm(
      'Reset all demo data? Doctors, specializations, schedules, appointments, invoices and payments you added or changed will be replaced with the sample data.',
    )
  )
    return false
  Object.keys(localStorage)
    .filter((k) => k.startsWith('cc_'))
    .forEach((k) => localStorage.removeItem(k))
  return true
}

/* Next id after the highest number in the list: nextId(doctors, 'DOC-', 4) → "DOC-0009" */
export function nextId(list, prefix, width) {
  const max = list.reduce((m, x) => Math.max(m, Number(String(x.id).split('-').pop()) || 0), 0)
  return `${prefix}${String(max + 1).padStart(width, '0')}`
}
