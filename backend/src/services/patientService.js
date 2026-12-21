import prisma from '../config/database.js'
import { ROLE_KEYS } from '../constants/roles.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import {
  countPatients,
  createPatient,
  findDuplicatePatient,
  findLatestPatientCode,
  findPatientByCode,
  findPatientById,
  findPatientByNationalId,
  findPatientByUserId,
  linkPatientToUser,
  listPatients,
  replaceClinicalRows,
  replaceEmergencyContact,
  updatePatient,
} from '../repositories/patientRepository.js'
import { findRoleByKey } from '../repositories/roleRepository.js'
import { findUserByEmail, updateUser } from '../repositories/userRepository.js'
import { createError } from '../utils/appError.js'
import { recordAuditHistory, recordAuditLog } from '../utils/auditLog.js'
import { getFilters } from '../utils/filter.js'
import { buildPaginationMeta, getPagination } from '../utils/pagination.js'
import { getSearchTerm } from '../utils/search.js'
import { getSorting } from '../utils/sorting.js'
import { toClientStatus, toDbStatus } from '../utils/serializers.js'

const GENDER_TO_DB = {
  Male: 'MALE',
  Female: 'FEMALE',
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

const GENDER_TO_CLIENT = {
  MALE: 'Male',
  FEMALE: 'Female',
  OTHER: 'Other',
  INTERSEX: 'Intersex',
  NON_BINARY: 'Non-binary',
  PREFER_NOT_TO_SAY: 'Prefer not to say',
}

const BLOOD_TO_DB = {
  'A+': 'A_POS',
  'A-': 'A_NEG',
  'B+': 'B_POS',
  'B-': 'B_NEG',
  'AB+': 'AB_POS',
  'AB-': 'AB_NEG',
  'O+': 'O_POS',
  'O-': 'O_NEG',
  Unknown: 'UNKNOWN',
}

const BLOOD_TO_CLIENT = {
  A_POS: 'A+',
  A_NEG: 'A-',
  B_POS: 'B+',
  B_NEG: 'B-',
  AB_POS: 'AB+',
  AB_NEG: 'AB-',
  O_POS: 'O+',
  O_NEG: 'O-',
  UNKNOWN: 'Unknown',
}

const MARITAL_TO_DB = {
  Single: 'SINGLE',
  Married: 'MARRIED',
  Divorced: 'DIVORCED',
  Widowed: 'WIDOWED',
  Separated: 'SEPARATED',
  'Domestic partnership': 'DOMESTIC_PARTNERSHIP',
}

const MARITAL_TO_CLIENT = {
  SINGLE: 'Single',
  MARRIED: 'Married',
  DIVORCED: 'Divorced',
  WIDOWED: 'Widowed',
  SEPARATED: 'Separated',
  DOMESTIC_PARTNERSHIP: 'Domestic partnership',
}

const CONTACT_TO_DB = {
  'SMS & Text': 'SMS',
  'Phone Call': 'PHONE_CALL',
  Email: 'EMAIL',
  SMS: 'SMS',
  PHONE_CALL: 'PHONE_CALL',
  EMAIL: 'EMAIL',
}

const CONTACT_TO_CLIENT = {
  SMS: 'SMS & Text',
  PHONE_CALL: 'Phone Call',
  EMAIL: 'Email',
}

const ALLERGY_TO_DB = {
  Mild: 'MILD',
  Moderate: 'MODERATE',
  Severe: 'SEVERE',
  'Life-threatening': 'LIFE_THREATENING',
}

const ALLERGY_TO_CLIENT = {
  MILD: 'Mild',
  MODERATE: 'Moderate',
  SEVERE: 'Severe',
  LIFE_THREATENING: 'Life-threatening',
}

const ALERT_TO_DB = {
  Low: 'LOW',
  Medium: 'MEDIUM',
  High: 'HIGH',
  Critical: 'CRITICAL',
}

const ALERT_TO_CLIENT = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
}

function digits(value) {
  let next = String(value ?? '').replace(/\D/g, '')
  if (next.startsWith('94') && next.length >= 11) next = `0${next.slice(2)}`
  return next
}

function toDateOnly(value) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function toTimeLabel(value) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function parseDateOnly(value) {
  return new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`)
}

function decimalOrNull(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null
  return Number(value)
}

function fullName(patient) {
  return `${patient.firstName} ${patient.lastName}`.trim()
}

function publicSnapshot(patient) {
  return {
    patientCode: patient.patientCode,
    firstName: patient.firstName,
    lastName: patient.lastName,
    email: patient.email,
    phone: patient.phone,
    gender: patient.gender,
    dateOfBirth: toDateOnly(patient.dateOfBirth),
    status: patient.status,
  }
}

function serializeListItem(patient) {
  return {
    id: patient.patientCode,
    numericId: patient.id,
    patientCode: patient.patientCode,
    name: fullName(patient),
    firstName: patient.firstName,
    lastName: patient.lastName,
    email: patient.email || '',
    phone: patient.phone,
    gender: GENDER_TO_CLIENT[patient.gender] || patient.gender,
    dateOfBirth: toDateOnly(patient.dateOfBirth),
    bloodGroup: BLOOD_TO_CLIENT[patient.bloodGroup] || '',
    address: [patient.address, patient.city, patient.postalCode].filter(Boolean).join(', '),
    status: toClientStatus(patient.status),
    registeredAt: toDateOnly(patient.registeredAt),
  }
}

function buildIntake(patient) {
  const emergency = patient.emergencyContact || {}
  const conditions = (patient.conditions || []).map((item) => item.name)
  return {
    patientId: patient.patientCode,
    registeredAt: patient.registeredAt ? new Date(patient.registeredAt).toISOString() : '',
    firstName: patient.firstName,
    lastName: patient.lastName,
    dateOfBirth: toDateOnly(patient.dateOfBirth),
    gender: GENDER_TO_CLIENT[patient.gender] || '',
    nationalId: patient.nationalId || '',
    maritalStatus: MARITAL_TO_CLIENT[patient.maritalStatus] || '',
    nationality: patient.nationality || '',
    photoName: patient.photo || '',
    language: patient.language || 'English (US)',
    accommodations: {
      interpreter: Boolean(patient.accommodations?.interpreter),
      wheelchair: Boolean(patient.accommodations?.wheelchair),
      vision: Boolean(patient.accommodations?.vision),
      hearing: Boolean(patient.accommodations?.hearing),
    },
    primaryPhone: patient.phone || '',
    altPhone: patient.alternatePhone || '',
    email: patient.email || '',
    preferredContact: CONTACT_TO_CLIENT[patient.contactPreference] || 'SMS & Text',
    address: patient.address || '',
    city: patient.city || '',
    postalCode: patient.postalCode || '',
    country: patient.country || 'Sri Lanka',
    billingSame: true,
    proxyName: emergency.name || '',
    relationship: emergency.relationship || '',
    emergencyPhone: emergency.phone || '',
    proxySecondaryPhone: emergency.secondaryPhone || '',
    proxyEmail: emergency.email || '',
    proxyAuthorized: Boolean(emergency.isAuthorizedProxy),
    bloodGroup: BLOOD_TO_CLIENT[patient.bloodGroup] || '',
    heightCm: patient.heightCm == null ? '' : String(patient.heightCm),
    weightKg: patient.weightKg == null ? '' : String(patient.weightKg),
    conditions: conditions.join('\n'),
    conditionFlags: conditions,
    surgeries: patient.surgeries || '',
    noSurgeries: !patient.surgeries,
    medications: (patient.medications || []).length
      ? patient.medications.map((item) => ({
        name: item.medicine,
        dosage: item.dosage || '',
        frequency: item.frequency || '',
        directions: item.directions || '',
      }))
      : [{ name: '', dosage: '', frequency: '', directions: '' }],
    allergies: (patient.allergies || []).length
      ? patient.allergies.map((item) => ({
        substance: item.substance,
        classification: item.classification || '',
        reaction: item.reaction || '',
        severity: ALLERGY_TO_CLIENT[item.severity] || 'Moderate',
      }))
      : [{ substance: '', classification: '', reaction: '', severity: 'Moderate' }],
    nkda: Boolean(patient.noKnownDrugAllergies),
    history: (patient.historyEntries || []).map((item) => item.entry).join('\n'),
    alerts: (patient.alerts || []).map((item) => ({
      title: item.title,
      severity: ALERT_TO_CLIENT[item.severity] || 'Medium',
      instructions: item.instructions || '',
    })),
    alertDraft: { title: '', severity: 'Medium', instructions: '' },
    confirmIntake: false,
  }
}

function serializeDetail(patient) {
  const list = serializeListItem(patient)
  const lastVisit = patient.appointments?.[0]
  const warning = (patient.alerts || [])
    .slice()
    .sort((left, right) => String(right.severity).localeCompare(String(left.severity)))[0]

  return {
    ...list,
    userId: patient.userId,
    alternatePhone: patient.alternatePhone || '',
    nationalId: patient.nationalId || '',
    maritalStatus: MARITAL_TO_CLIENT[patient.maritalStatus] || '',
    nationality: patient.nationality || '',
    language: patient.language || '',
    pronouns: patient.pronouns || '',
    city: patient.city || '',
    postalCode: patient.postalCode || '',
    country: patient.country || '',
    contactPreference: CONTACT_TO_CLIENT[patient.contactPreference] || '',
    coverage: patient.coverage === 'INSURED' ? 'Insured' : 'Self-pay',
    consent: patient.consent === 'CONFIRMED' ? 'Confirmed' : 'Pending',
    emergencyName: patient.emergencyContact?.name || '',
    emergencyPhone: patient.emergencyContact?.phone || '',
    emergencyRelationship: patient.emergencyContact?.relationship || '',
    registeredTime: toTimeLabel(patient.registeredAt),
    registeredBy: patient.registeredBy?.name || 'Front desk',
    lastVisitAt: lastVisit ? toDateOnly(lastVisit.date) : '',
    lastVisitType: lastVisit ? String(lastVisit.type || '').replaceAll('_', ' ').toLowerCase() : '',
    allergies: (patient.allergies || []).map((item) => ({
      name: item.substance,
      level: ALLERGY_TO_CLIENT[item.severity] || item.severity,
    })),
    conditions: (patient.conditions || []).map((item) => item.name),
    warning: warning ? `${warning.title}${warning.instructions ? `: ${warning.instructions}` : ''}` : '',
    visits: (patient.appointments || []).map((item) => ({
      id: item.appointmentCode,
      clinician: item.doctor?.user?.name || 'Clinician',
      specialty: item.doctor?.specialization?.name || '',
      at: toDateOnly(item.date),
      status: String(item.status || '').toLowerCase(),
    })),
    consultCount: patient._count?.consultations || 0,
    prescriptionCount: patient._count?.prescriptions || 0,
    intake: buildIntake(patient),
  }
}

function normalizePayload(body = {}) {
  const firstName = String(body.firstName || '').trim()
  const lastName = String(body.lastName || '').trim()
  const email = String(body.email || '').trim().toLowerCase()
  const nationalId = String(body.nationalId || '').trim() || null
  const conditions = [
    ...(Array.isArray(body.conditionFlags) ? body.conditionFlags : []),
    ...String(body.conditions || '').split('\n'),
  ].map((item) => String(item || '').trim()).filter(Boolean)

  return {
    patient: {
      firstName,
      lastName,
      email,
      phone: digits(body.primaryPhone || body.phone),
      alternatePhone: digits(body.altPhone || body.alternatePhone) || null,
      gender: GENDER_TO_DB[body.gender],
      dateOfBirth: parseDateOnly(body.dateOfBirth),
      bloodGroup: body.bloodGroup ? BLOOD_TO_DB[body.bloodGroup] || null : null,
      maritalStatus: body.maritalStatus ? MARITAL_TO_DB[body.maritalStatus] || null : null,
      nationalId,
      nationality: String(body.nationality || '').trim() || null,
      language: String(body.language || '').trim() || null,
      photo: String(body.photoName || '').trim() || null,
      address: String(body.address || '').trim() || null,
      city: String(body.city || '').trim() || null,
      postalCode: String(body.postalCode || '').trim() || null,
      country: String(body.country || '').trim() || null,
      contactPreference: CONTACT_TO_DB[body.preferredContact] || 'SMS',
      consent: body.confirmIntake ? 'CONFIRMED' : 'PENDING',
      accommodations: {
        interpreter: Boolean(body.accommodations?.interpreter),
        wheelchair: Boolean(body.accommodations?.wheelchair),
        vision: Boolean(body.accommodations?.vision),
        hearing: Boolean(body.accommodations?.hearing),
      },
      heightCm: decimalOrNull(body.heightCm),
      weightKg: decimalOrNull(body.weightKg),
      noKnownDrugAllergies: Boolean(body.nkda),
      surgeries: body.noSurgeries ? null : (String(body.surgeries || '').trim() || null),
    },
    emergency: {
      name: String(body.proxyName || body.emergencyName || '').trim(),
      relationship: String(body.relationship || body.emergencyRelationship || '').trim(),
      phone: digits(body.emergencyPhone),
      secondaryPhone: digits(body.proxySecondaryPhone) || null,
      email: String(body.proxyEmail || '').trim() || null,
      isAuthorizedProxy: Boolean(body.proxyAuthorized),
    },
    clinical: {
      allergies: body.nkda
        ? []
        : (Array.isArray(body.allergies) ? body.allergies : [])
          .filter((item) => String(item?.substance || '').trim())
          .map((item) => ({
            substance: String(item.substance).trim(),
            classification: String(item.classification || '').trim() || null,
            reaction: String(item.reaction || '').trim() || null,
            severity: ALLERGY_TO_DB[item.severity] || 'MODERATE',
          })),
      conditions: [...new Set(conditions)].map((name) => ({ name })),
      medications: (Array.isArray(body.medications) ? body.medications : [])
        .filter((item) => String(item?.name || '').trim())
        .map((item) => ({
          medicine: String(item.name).trim(),
          dosage: String(item.dosage || '').trim() || null,
          frequency: String(item.frequency || '').trim() || null,
          directions: String(item.directions || '').trim() || null,
        })),
      alerts: (Array.isArray(body.alerts) ? body.alerts : [])
        .filter((item) => String(item?.title || '').trim())
        .map((item) => ({
          title: String(item.title).trim(),
          severity: ALERT_TO_DB[item.severity] || 'MEDIUM',
          instructions: String(item.instructions || '').trim() || null,
        })),
      historyEntries: String(body.history || '').trim()
        ? [{ period: 'Intake', entry: String(body.history).trim() }]
        : [],
    },
  }
}

async function nextPatientCode(tx) {
  const year = new Date().getFullYear()
  const prefix = `PAT-${year}-`
  const latest = await findLatestPatientCode(prefix, tx)
  const serial = latest ? Number(latest.slice(prefix.length)) + 1 : 1
  return `${prefix}${String(serial).padStart(4, '0')}`
}

async function resolvePatient(idValue) {
  const raw = String(idValue || '').trim()
  if (!raw) return null
  if (/^PAT-/i.test(raw)) return findPatientByCode(raw)
  if (/^USR-/i.test(raw)) {
    const userId = Number(raw.replace(/\D/g, ''))
    return Number.isInteger(userId) ? findPatientByUserId(userId) : null
  }
  if (/^\d+$/.test(raw)) return findPatientById(Number(raw))
  return findPatientByCode(raw)
}

async function assertNoDuplicate(payload, excludeId = null, tx = null) {
  if (payload.patient.nationalId) {
    const existingNic = await findPatientByNationalId(payload.patient.nationalId, tx)
    if (existingNic && existingNic.id !== excludeId) {
      throw createError('A patient with this national ID already exists.', HTTP_STATUS.CONFLICT, [
        { field: 'nationalId', message: 'This national ID is already registered.' },
      ])
    }
  }

  const duplicate = await findDuplicatePatient({
    email: payload.patient.email,
    phone: payload.patient.phone,
    dateOfBirth: payload.patient.dateOfBirth,
    firstName: payload.patient.firstName,
    lastName: payload.patient.lastName,
    excludeId,
  }, tx)

  if (duplicate) {
    throw createError('A patient with these details already exists.', HTTP_STATUS.CONFLICT, [
      { field: 'email', message: `This record matches ${duplicate.patientCode}.` },
    ])
  }
}

function buildWhere(query) {
  const search = getSearchTerm(query)
  const filters = getFilters(query, ['gender', 'status'])
  const where = {}

  if (filters.gender) {
    where.gender = GENDER_TO_DB[filters.gender] || String(filters.gender).toUpperCase()
  }
  if (filters.status) {
    where.status = toDbStatus(filters.status)
  }

  if (search) {
    const phone = digits(search)
    where.OR = [
      { patientCode: { contains: search } },
      { firstName: { contains: search } },
      { lastName: { contains: search } },
      { email: { contains: search } },
      { phone: { contains: phone || search } },
    ]
  }

  return where
}

export async function getPatients(query = {}) {
  const pagination = getPagination(query, { defaultLimit: 6 })
  const sorting = getSorting(query, {
    allowedFields: ['registeredAt', 'firstName', 'patientCode', 'status'],
    defaultField: 'registeredAt',
  })
  const where = buildWhere(query)
  const { records, total } = await listPatients({
    where,
    skip: pagination.skip,
    take: pagination.limit,
    orderBy: { [sorting.field]: sorting.order },
  })

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)

  const [directoryTotal, active, inactive, newThisMonth] = await Promise.all([
    countPatients({}),
    countPatients({ status: 'ACTIVE' }),
    countPatients({ status: 'INACTIVE' }),
    countPatients({ registeredAt: { gte: monthStart } }),
  ])

  return {
    records: records.map(serializeListItem),
    pagination: buildPaginationMeta({ ...pagination, total }),
    summary: {
      total: directoryTotal,
      active,
      inactive,
      newThisMonth,
    },
  }
}

export async function getPatientRecord(idValue, actor, context = {}) {
  let patient = null

  if (actor.roleKey === ROLE_KEYS.PATIENT) {
    patient = await findPatientByUserId(actor.numericId)
    if (!patient) {
      throw createError('Patient record not found.', HTTP_STATUS.NOT_FOUND)
    }
    const requested = String(idValue || '').trim()
    const ownIds = new Set([
      patient.patientCode,
      String(patient.id),
      `USR-${actor.numericId}`,
      String(actor.numericId),
    ])
    if (requested && !ownIds.has(requested) && requested !== patient.patientCode) {
      const other = await resolvePatient(requested)
      if (other && other.id !== patient.id) {
        await recordAuditLog({
          actor,
          action: 'Unauthorized access',
          module: 'Patient Management',
          resource: other.patientCode,
          description: `${actor.name} attempted to open another patient's record.`,
          ip: context.ip,
          userAgent: context.userAgent,
          status: 'WARNING',
        })
        throw createError('You can only access your own records.', HTTP_STATUS.FORBIDDEN)
      }
    }
  } else {
    patient = await resolvePatient(idValue)
  }

  if (!patient) {
    throw createError('Patient record not found.', HTTP_STATUS.NOT_FOUND)
  }

  await recordAuditLog({
    actor,
    action: 'Viewed patient record',
    module: 'Patient Management',
    resource: patient.patientCode,
    description: `${actor.name} opened patient ${patient.patientCode}.`,
    ip: context.ip,
    userAgent: context.userAgent,
    status: 'SUCCESSFUL',
  })

  return serializeDetail(patient)
}

export async function registerPatient(payload, actor, context = {}) {
  const normalized = normalizePayload(payload)
  await assertNoDuplicate(normalized)

  const created = await prisma.$transaction(async (tx) => {
    await assertNoDuplicate(normalized, null, tx)
    let patientCode = await nextPatientCode(tx)
    let patient

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        patient = await createPatient({
          ...normalized.patient,
          patientCode,
          registeredById: actor.numericId,
          emergencyContact: { create: normalized.emergency },
          allergies: { create: normalized.clinical.allergies },
          conditions: { create: normalized.clinical.conditions },
          medications: { create: normalized.clinical.medications },
          alerts: { create: normalized.clinical.alerts },
          historyEntries: { create: normalized.clinical.historyEntries },
        }, tx)
        break
      } catch (error) {
        if (error.code !== 'P2002' || attempt === 2) throw error
        patientCode = await nextPatientCode(tx)
      }
    }

    await recordAuditHistory({
      actor,
      action: 'Registered patient',
      module: 'Patient Management',
      entityType: 'Patient',
      entityId: patient.patientCode,
      description: `${actor.name} registered ${fullName(patient)} (${patient.patientCode}).`,
      newValues: publicSnapshot(patient),
      ip: context.ip || null,
      tx,
    })

    const existingUser = patient.email ? await findUserByEmail(patient.email, tx) : null
    if (existingUser && (existingUser.role?.key === ROLE_KEYS.VISITOR || existingUser.role?.key === ROLE_KEYS.PATIENT)) {
      const alreadyLinked = await findPatientByUserId(existingUser.id, tx)
      if (!alreadyLinked) {
        const patientRole = existingUser.role?.key === ROLE_KEYS.PATIENT
          ? existingUser.role
          : await findRoleByKey(ROLE_KEYS.PATIENT)
        if (!patientRole) {
          throw createError('The Patient role is not configured.', HTTP_STATUS.INTERNAL_SERVER_ERROR)
        }
        const linked = await linkPatientToUser(patient.id, existingUser.id, tx)
        if (linked.count !== 1) {
          throw createError('This patient record could not be linked.', HTTP_STATUS.CONFLICT)
        }
        await updateUser(existingUser.id, {
          roleId: patientRole.id,
          status: existingUser.status === 'PENDING' ? 'ACTIVE' : existingUser.status,
          designation: existingUser.role?.key === ROLE_KEYS.VISITOR ? 'Patient' : existingUser.designation,
        }, tx)
        return findPatientById(patient.id, tx)
      }
    }

    return patient
  })

  return serializeDetail(created)
}

export async function updatePatientRecord(idValue, payload, actor, context = {}) {
  const existing = await resolvePatient(idValue)
  if (!existing) {
    throw createError('Patient record not found.', HTTP_STATUS.NOT_FOUND)
  }

  const normalized = normalizePayload(payload)
  await assertNoDuplicate(normalized, existing.id)

  const updated = await prisma.$transaction(async (tx) => {
    await assertNoDuplicate(normalized, existing.id, tx)
    await replaceEmergencyContact(existing.id, normalized.emergency, tx)
    await replaceClinicalRows(existing.id, normalized.clinical, tx)
    const next = await updatePatient(existing.id, normalized.patient, tx)
    await recordAuditHistory({
      actor,
      action: 'Updated patient',
      module: 'Patient Management',
      entityType: 'Patient',
      entityId: existing.patientCode,
      description: `${actor.name} updated ${fullName(next)} (${existing.patientCode}).`,
      oldValues: publicSnapshot(existing),
      newValues: publicSnapshot(next),
      ip: context.ip || null,
      tx,
    })
    return next
  })

  return serializeDetail(updated)
}

export async function updatePatientStatus(idValue, statusValue, actor, context = {}) {
  const existing = await resolvePatient(idValue)
  if (!existing) {
    throw createError('Patient record not found.', HTTP_STATUS.NOT_FOUND)
  }

  const status = toDbStatus(statusValue)
  const updated = await prisma.$transaction(async (tx) => {
    const next = await updatePatient(existing.id, { status }, tx)
    await recordAuditHistory({
      actor,
      action: 'Updated patient status',
      module: 'Patient Management',
      entityType: 'Patient',
      entityId: existing.patientCode,
      description: `${actor.name} changed ${fullName(next)} from ${existing.status.toLowerCase()} to ${status.toLowerCase()}.`,
      oldValues: { status: existing.status },
      newValues: { status },
      ip: context.ip || null,
      tx,
    })
    return next
  })

  return serializeDetail(updated)
}
