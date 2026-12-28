import { register } from 'tsx/esm/api'
import dotenv from 'dotenv'

// Prisma 7 generates a TypeScript client. Register tsx before that import.
register()
dotenv.config()

const { PrismaClient } = await import('../generated/prisma/client.ts')
const { PrismaMariaDb } = await import('@prisma/adapter-mariadb')
const { hashPassword } = await import('../src/utils/password.js')
const { ROLES, ROLE_KEYS } = await import('../src/constants/roles.js')

const ACTIONS = ['VIEW', 'CREATE', 'EDIT', 'DELETE']

function requireEnv(name) {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}. Add it to backend/.env before seeding.`)
  }
  return value
}

function readEnv(name, fallback) {
  return process.env[name]?.trim() || fallback
}

function grants(moduleKey, actions) {
  return actions.map((action) => ({ moduleKey, action }))
}

function grantAll(moduleKeys) {
  return moduleKeys.flatMap((moduleKey) => grants(moduleKey, ACTIONS))
}

const ADMIN_MODULES = [
  'admin.dashboard',
  'admin.users',
  'admin.roles',
  'admin.patients',
  'admin.appointments',
  'admin.doctors',
  'admin.records',
  'admin.prescriptions',
  'admin.billing',
  'admin.reports',
  'admin.audit',
  'admin.settings',
]

const ROLE_DEFINITIONS = [
  {
    key: ROLE_KEYS.VISITOR,
    name: ROLES.VISITOR,
    description: 'Default role for newly registered users. No protected portal access until an administrator assigns a role.',
    isSystem: true,
    isProtected: false,
    permissions: [],
  },
  {
    key: ROLE_KEYS.PATIENT,
    name: ROLES.PATIENT,
    description: 'Patient portal access for personal profile, appointments, records, consultations, and prescriptions.',
    isSystem: true,
    isProtected: false,
    permissions: [
      ...grants('patient.dashboard', ['VIEW']),
      ...grants('patient.profile', ['VIEW', 'EDIT']),
      ...grants('patient.record', ['VIEW']),
      ...grants('patient.consultations', ['VIEW']),
      ...grants('patient.prescriptions', ['VIEW']),
    ],
  },
  {
    key: ROLE_KEYS.DOCTOR,
    name: ROLES.DOCTOR,
    description: 'Doctor portal access for appointments, consultations, medical records, and prescriptions.',
    isSystem: true,
    isProtected: false,
    permissions: [
      ...grants('admin.patients', ['VIEW']),
      ...grants('admin.records', ['VIEW', 'EDIT']),
      ...grants('doctor.dashboard', ['VIEW']),
      ...grants('doctor.appointments', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('doctor.consultations', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('doctor.history', ['VIEW']),
      ...grants('doctor.records', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('doctor.prescriptions', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('doctor.rx', ['VIEW']),
    ],
  },
  {
    key: ROLE_KEYS.RECEPTIONIST,
    name: ROLES.RECEPTIONIST,
    description: 'Receptionist portal access for front desk, patient registration, appointments, and doctor schedules.',
    isSystem: true,
    isProtected: false,
    permissions: [
      ...grants('admin.dashboard', ['VIEW']),
      ...grants('admin.patients', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('admin.appointments', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('admin.billing', ['VIEW', 'CREATE']),
      ...grants('reception.desk', ['VIEW']),
      ...grants('reception.patients', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('reception.appointments', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('reception.schedules', ['VIEW']),
    ],
  },
  {
    key: ROLE_KEYS.BILLING,
    name: ROLES.BILLING_STAFF,
    description: 'Billing Staff portal access for invoices, payments, billing history, and the billing counter.',
    isSystem: true,
    isProtected: false,
    permissions: [
      ...grants('admin.billing', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('billing.overview', ['VIEW']),
      ...grants('billing.history', ['VIEW']),
      ...grants('billing.payments', ['VIEW', 'CREATE']),
      ...grants('billing.counter', ['VIEW', 'CREATE', 'EDIT']),
      ...grants('billing.invoices', ['VIEW', 'CREATE', 'EDIT']),
    ],
  },
  {
    key: ROLE_KEYS.ADMIN,
    name: ROLES.CLINIC_ADMINISTRATOR,
    description: 'Administrative portal access for users, roles, clinic operations, reports, and audit management.',
    isSystem: true,
    isProtected: true,
    permissions: grantAll(ADMIN_MODULES),
  },
]

function createPrismaClient() {
  const databaseUrl = requireEnv('DATABASE_URL')
  if (!databaseUrl.startsWith('mysql://')) {
    throw new Error('DATABASE_URL must be a MySQL connection string that starts with mysql://.')
  }

  const adapter = new PrismaMariaDb(databaseUrl)
  return new PrismaClient({ adapter })
}

async function seedRoles(prisma) {
  const rolesByKey = {}

  for (const definition of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { name: definition.name },
      update: {
        key: definition.key,
        description: definition.description,
        isSystem: definition.isSystem,
        isProtected: definition.isProtected,
        status: 'ACTIVE',
      },
      create: {
        key: definition.key,
        name: definition.name,
        description: definition.description,
        isSystem: definition.isSystem,
        isProtected: definition.isProtected,
        status: 'ACTIVE',
      },
    })

    rolesByKey[definition.key] = role
  }

  return rolesByKey
}

async function seedPermissions(prisma, rolesByKey) {
  for (const definition of ROLE_DEFINITIONS) {
    const role = rolesByKey[definition.key]

    await prisma.rolePermission.deleteMany({
      where: { roleId: role.id },
    })

    if (definition.permissions.length === 0) {
      continue
    }

    await prisma.rolePermission.createMany({
      data: definition.permissions.map((permission) => ({
        roleId: role.id,
        moduleKey: permission.moduleKey,
        action: permission.action,
      })),
    })
  }
}

async function seedDepartments(prisma) {
  const names = ['Clinic Administration', 'Front Desk', 'Billing', 'Outpatient']
  const departments = {}

  for (const name of names) {
    departments[name] = await prisma.department.upsert({
      where: { name },
      update: { status: 'ACTIVE' },
      create: { name, status: 'ACTIVE' },
    })
  }

  return departments
}

async function upsertUser(prisma, data) {
  return prisma.user.upsert({
    where: { email: data.email },
    update: {
      employeeId: data.employeeId,
      name: data.name,
      passwordHash: data.passwordHash,
      phone: data.phone,
      roleId: data.roleId,
      status: data.status,
      departmentId: data.departmentId,
      designation: data.designation,
    },
    create: data,
  })
}

async function seedUsers(prisma, rolesByKey, departments) {
  const demoPassword = requireEnv('SEED_DEMO_PASSWORD')
  const adminPassword = requireEnv('SEED_ADMIN_PASSWORD')
  const demoPasswordHash = await hashPassword(demoPassword)
  const adminPasswordHash = await hashPassword(adminPassword)

  const visitor = await upsertUser(prisma, {
    name: readEnv('SEED_VISITOR_NAME', 'Demo Visitor'),
    email: readEnv('SEED_VISITOR_EMAIL', 'visitor@fuchsius.com'),
    passwordHash: demoPasswordHash,
    phone: '0770000001',
    roleId: rolesByKey[ROLE_KEYS.VISITOR].id,
    status: 'PENDING',
    designation: 'Registered Visitor',
  })

  const patientUser = await upsertUser(prisma, {
    employeeId: 'PAT-001',
    name: readEnv('SEED_PATIENT_NAME', 'Amaya Fernando'),
    email: readEnv('SEED_PATIENT_EMAIL', 'patient@gmail.com'),
    passwordHash: demoPasswordHash,
    phone: '0770000002',
    roleId: rolesByKey[ROLE_KEYS.PATIENT].id,
    status: 'ACTIVE',
    designation: 'Patient',
  })

  const doctorUser = await upsertUser(prisma, {
    employeeId: 'DOC-001',
    name: readEnv('SEED_DOCTOR_NAME', 'Dr. Kamal Silva'),
    email: readEnv('SEED_DOCTOR_EMAIL', 'doctor@gmail.com'),
    passwordHash: demoPasswordHash,
    phone: '0770000003',
    roleId: rolesByKey[ROLE_KEYS.DOCTOR].id,
    status: 'ACTIVE',
    departmentId: departments.Outpatient.id,
    designation: 'General Physician',
  })

  const receptionist = await upsertUser(prisma, {
    employeeId: 'REC-001',
    name: readEnv('SEED_RECEPTIONIST_NAME', 'Nadeesha Perera'),
    email: readEnv('SEED_RECEPTIONIST_EMAIL', 'receptionist@fuchsius.com'),
    passwordHash: demoPasswordHash,
    phone: '0770000004',
    roleId: rolesByKey[ROLE_KEYS.RECEPTIONIST].id,
    status: 'ACTIVE',
    departmentId: departments['Front Desk'].id,
    designation: 'Receptionist',
  })

  const billingStaff = await upsertUser(prisma, {
    employeeId: 'BIL-001',
    name: readEnv('SEED_BILLING_NAME', 'Kavindi Jayawardena'),
    email: readEnv('SEED_BILLING_EMAIL', 'billing@fuchsius.com'),
    passwordHash: demoPasswordHash,
    phone: '0770000005',
    roleId: rolesByKey[ROLE_KEYS.BILLING].id,
    status: 'ACTIVE',
    departmentId: departments.Billing.id,
    designation: 'Billing Staff',
  })

  const admin = await upsertUser(prisma, {
    employeeId: 'ADM-001',
    name: readEnv('SEED_ADMIN_NAME', 'Dr. Sarah Jenkins'),
    email: requireEnv('SEED_ADMIN_EMAIL'),
    passwordHash: adminPasswordHash,
    phone: '0770000006',
    roleId: rolesByKey[ROLE_KEYS.ADMIN].id,
    status: 'ACTIVE',
    departmentId: departments['Clinic Administration'].id,
    designation: 'Clinic Administrator',
  })

  return { visitor, patientUser, doctorUser, receptionist, billingStaff, admin }
}

async function seedProfiles(prisma, users) {
  const specialization = await prisma.specialization.upsert({
    where: { name: 'General Physician' },
    update: {
      code: 'GEN',
      description: 'General outpatient consultations.',
      status: 'ACTIVE',
    },
    create: {
      name: 'General Physician',
      code: 'GEN',
      description: 'General outpatient consultations.',
      status: 'ACTIVE',
    },
  })

  const patient = await prisma.patient.upsert({
    where: { patientCode: 'PAT-2026-0001' },
    update: {
      userId: users.patientUser.id,
      firstName: 'Amaya',
      lastName: 'Fernando',
      email: users.patientUser.email,
      phone: users.patientUser.phone || '0770000002',
      gender: 'FEMALE',
      dateOfBirth: new Date('1994-04-12'),
      status: 'ACTIVE',
    },
    create: {
      patientCode: 'PAT-2026-0001',
      userId: users.patientUser.id,
      firstName: 'Amaya',
      lastName: 'Fernando',
      email: users.patientUser.email,
      phone: users.patientUser.phone || '0770000002',
      gender: 'FEMALE',
      dateOfBirth: new Date('1994-04-12'),
      status: 'ACTIVE',
    },
  })

  const doctor = await prisma.doctor.upsert({
    where: { userId: users.doctorUser.id },
    update: {
      doctorCode: 'DOC-0001',
      specializationId: specialization.id,
      title: 'DR',
      gender: 'MALE',
      nic: '199012345678',
      slmcNo: '123456',
      qualification: 'MBBS',
      experienceYears: 8,
      consultationFee: '2500.00',
      room: 'OPD-01',
      status: 'ACTIVE',
    },
    create: {
      doctorCode: 'DOC-0001',
      userId: users.doctorUser.id,
      specializationId: specialization.id,
      title: 'DR',
      gender: 'MALE',
      nic: '199012345678',
      slmcNo: '123456',
      qualification: 'MBBS',
      experienceYears: 8,
      consultationFee: '2500.00',
      room: 'OPD-01',
      status: 'ACTIVE',
    },
  })


  const defaultWeek = [
    { dayOfWeek: 'MON', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'TUE', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'WED', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'THU', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'FRI', isWorking: true, startTime: '09:00', endTime: '17:00', breakStart: '12:30', breakEnd: '13:30' },
    { dayOfWeek: 'SAT', isWorking: true, startTime: '09:00', endTime: '13:00', breakStart: null, breakEnd: null },
    { dayOfWeek: 'SUN', isWorking: false, startTime: null, endTime: null, breakStart: null, breakEnd: null },
  ]

  for (const day of defaultWeek) {
    await prisma.doctorScheduleDay.upsert({
      where: { doctorId_dayOfWeek: { doctorId: doctor.id, dayOfWeek: day.dayOfWeek } },
      update: day,
      create: { doctorId: doctor.id, ...day },
    })
  }

  const extraSpecializations = [
    { name: 'Cardiology', code: 'CARD', description: 'Heart and blood vessel conditions.' },
    { name: 'Dermatology', code: 'DERM', description: 'Skin, hair, and nail conditions.' },
    { name: 'ENT', code: 'ENT', description: 'Ear, nose, and throat care.' },
    { name: 'Neurology', code: 'NEUR', description: 'Brain, spinal cord, and nerve disorders.' },
    { name: 'Orthopedics', code: 'ORTH', description: 'Bones, joints, and muscles.' },
    { name: 'Pediatrics', code: 'PED', description: 'Medical care for infants, children, and teens.' },
  ]

  for (const spec of extraSpecializations) {
    await prisma.specialization.upsert({
      where: { name: spec.name },
      update: { code: spec.code, description: spec.description, status: 'ACTIVE' },
      create: { ...spec, status: 'ACTIVE' },
    })
  }

  return { specialization, patient, doctor }
}

async function main() {
  const prisma = createPrismaClient()

  try {
    const rolesByKey = await seedRoles(prisma)
    await seedPermissions(prisma, rolesByKey)
    const departments = await seedDepartments(prisma)
    const users = await seedUsers(prisma, rolesByKey, departments)
    const profiles = await seedProfiles(prisma, users)

    const visitorRole = await prisma.role.findUnique({
      where: { name: ROLES.VISITOR },
    })

    if (!visitorRole || visitorRole.key !== ROLE_KEYS.VISITOR) {
      throw new Error('VISITOR role was not seeded. Public signup cannot assign the default role.')
    }

    console.log('Seed completed successfully.')
    console.log(`Roles: ${Object.keys(rolesByKey).length}`)
    console.log(`Visitor role id: ${visitorRole.id}`)
    console.log(`Demo users: ${Object.keys(users).length}`)
    console.log(`Patient profile: ${profiles.patient.patientCode}`)
    console.log(`Doctor profile: ${profiles.doctor.doctorCode}`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error('Seed failed:', error.message)
  process.exit(1)
})
