import assert from 'node:assert/strict'
import test from 'node:test'
import { validateAppointmentCreatePayload } from '../../src/validators/appointmentValidators.js'
import { validateDoctorAvailabilityPayload, validateDoctorLeavePayload } from '../../src/validators/doctorAvailabilityValidators.js'
import { validateDoctorPayload } from '../../src/validators/doctorValidators.js'
import { validateSpecializationPayload } from '../../src/validators/specializationValidators.js'
import { addDaysISO, todayISO } from '../../src/utils/scheduleSlots.js'

test('specialization validator accepts valid payload and rejects bad code', () => {
  assert.equal(
    validateSpecializationPayload({ body: { name: 'Cardiology', code: 'CARD', status: 'Active' } }).valid,
    true,
  )
  assert.equal(
    validateSpecializationPayload({ body: { name: 'C', code: 'INVALID_CODE_LONG' } }).valid,
    false,
  )
})

test('doctor validator checks NIC, SLMC, phone, experience, and fee bounds', () => {
  const validDoctor = {
    title: 'Dr.',
    fullName: 'Nimal Perera',
    gender: 'Male',
    nic: '197812345678',
    specializationId: 1,
    slmcNo: '18452',
    qualification: 'MBBS, MD',
    experienceYears: 12,
    consultationFee: 3500,
    phone: '0771234567',
    email: 'nimal@clinic.lk',
  }
  assert.equal(validateDoctorPayload({ body: validDoctor }).valid, true)
  assert.equal(validateDoctorPayload({ body: { ...validDoctor, consultationFee: 100 } }).valid, false)
  assert.equal(validateDoctorPayload({ body: { ...validDoctor, slmcNo: '12' } }).valid, false)
})

test('doctor availability and leave validators enforce valid ranges', () => {
  assert.equal(
    validateDoctorAvailabilityPayload({
      body: {
        slotMinutes: 15,
        scheduleDays: [
          { dayOfWeek: 'MON', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
          { dayOfWeek: 'SUN', isWorking: false },
        ],
      },
    }).valid,
    true,
  )

  assert.equal(
    validateDoctorLeavePayload({ body: { fromDate: '2026-12-30', toDate: '2026-12-29', reason: 'Leave' } }).valid,
    false,
  )
})

test('appointment create validator accepts a valid booking', () => {
  const tomorrow = addDaysISO(todayISO(), 1)
  assert.equal(
    validateAppointmentCreatePayload({
      body: {
        patientId: 'PAT-2026-0001',
        doctorId: 'DOC-0001',
        date: tomorrow,
        startTime: '09:30',
        type: 'Consultation',
        channel: 'Walk-in',
        reason: 'Routine follow-up check',
      },
    }).valid,
    true,
  )
})
