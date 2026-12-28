import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addDaysISO,
  dayOfWeekFromISO,
  dayWorkingMinutes,
  fromMinutes,
  generateDaySlots,
  rangesOverlap,
  toMinutes,
  validateScheduleDay,
} from '../../src/utils/scheduleSlots.js'

test('toMinutes and fromMinutes round-trip cleanly', () => {
  assert.equal(toMinutes('09:30'), 570)
  assert.equal(fromMinutes(570), '09:30')
  assert.equal(toMinutes('25:00'), null)
})

test('generateDaySlots skips lunch break and respects slot duration', () => {
  const day = {
    isWorking: true,
    startTime: '09:00',
    endTime: '14:00',
    breakStart: '12:00',
    breakEnd: '13:00',
  }
  const slots = generateDaySlots(day, 30).map(fromMinutes)
  assert.deepEqual(slots, ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '13:30'])
  assert.equal(dayWorkingMinutes(day, 30), 240)
})

test('validateScheduleDay catches invalid working and break intervals', () => {
  assert.ok(
    validateScheduleDay({ isWorking: true, startTime: '17:00', endTime: '09:00' }, 15),
  )
  assert.ok(
    validateScheduleDay(
      { isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '' },
      15,
    ),
  )
  assert.ok(
    validateScheduleDay(
      { isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '08:00', breakEnd: '09:30' },
      15,
    ),
  )
  assert.equal(
    validateScheduleDay(
      { isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
      15,
    ),
    null,
  )
})

test('rangesOverlap handles adjacent and overlapping intervals accurately', () => {
  assert.equal(rangesOverlap(540, 555, 555, 570), false)
  assert.equal(rangesOverlap(540, 560, 555, 570), true)
  assert.equal(rangesOverlap(555, 570, 540, 560), true)
})

test('dayOfWeekFromISO and addDaysISO compute calendar dates correctly', () => {
  assert.equal(dayOfWeekFromISO('2026-12-28'), 'MON')
  assert.equal(addDaysISO('2026-12-28', 7), '2027-01-04')
  assert.equal(dayOfWeekFromISO('2027-01-03'), 'SUN')
})
