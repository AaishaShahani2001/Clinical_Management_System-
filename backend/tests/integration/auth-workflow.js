const BASE = 'http://localhost:5000/api/v1'

async function request(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = await response.json()
  return { status: response.status, payload }
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const results = []

function record(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`)
}

const stamp = Date.now()
const visitorEmail = `visitor.${stamp}@example.com`

try {
  const signup = await request('/auth/signup', {
    method: 'POST',
    body: {
      fullName: 'Test Visitor',
      email: visitorEmail,
      phone: '0771234567',
      password: 'Password1',
      confirmPassword: 'Password1',
      role: 'ADMIN',
    },
  })
  record('A signup creates visitor', signup.status === 201 && signup.payload.data.user.roleKey === 'visitor' && signup.payload.data.user.status === 'pending')

  const pendingLogin = await request('/auth/login', {
    method: 'POST',
    body: { identifier: visitorEmail, password: 'Password1' },
  })
  record('F pending visitor cannot sign in', pendingLogin.status === 403)

  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: { identifier: 'admin@fuchsius.com', password: 'Admin@12345' },
  })
  record('Admin can sign in', adminLogin.status === 200 && Boolean(adminLogin.payload.data.token))
  const adminToken = adminLogin.payload.data.token

  const users = await request('/users', { token: adminToken })
  const created = users.payload.data.users.find((user) => user.email === visitorEmail)
  record('A visitor appears in user management', Boolean(created) && created.roleKey === 'visitor' && created.status === 'pending')

  const visitorDenied = await request('/users')
  record('E unauthenticated admin API rejected', visitorDenied.status === 401)

  const assign = await request(`/users/${created.id}/role`, {
    method: 'PATCH',
    token: adminToken,
    body: { role: 'Patient' },
  })
  record('B admin assigns patient', assign.status === 200 && assign.payload.data.user.roleKey === 'patient' && assign.payload.data.user.status === 'active')

  const patientLogin = await request('/auth/login', {
    method: 'POST',
    body: { identifier: visitorEmail, password: 'Password1' },
  })
  record('B assigned patient can sign in', patientLogin.status === 200 && patientLogin.payload.data.user.roleKey === 'patient')
  const patientToken = patientLogin.payload.data.token

  const patientUsers = await request('/users', { token: patientToken })
  record('E patient cannot access admin users API', patientUsers.status === 403)

  const ownPatient = await request('/patients/1', { token: patientToken })
  record('E patient ownership enforced', ownPatient.status === 403 || ownPatient.status === 404)

  const staffEmail = `staff.${stamp}@example.com`
  await request('/auth/signup', {
    method: 'POST',
    body: {
      fullName: 'Test Staff',
      email: staffEmail,
      phone: '0771234568',
      password: 'Password1',
      confirmPassword: 'Password1',
    },
  })
  const usersAfterStaff = await request('/users', { token: adminToken })
  const staffUser = usersAfterStaff.payload.data.users.find((user) => user.email === staffEmail)
  const assignDoctor = await request(`/users/${staffUser.id}/role`, {
    method: 'PATCH',
    token: adminToken,
    body: { role: 'Doctor' },
  })
  const doctorLogin = await request('/auth/login', {
    method: 'POST',
    body: { identifier: staffEmail, password: 'Password1' },
  })
  record('C admin assigns doctor and doctor can sign in', assignDoctor.status === 200 && doctorLogin.status === 200 && doctorLogin.payload.data.user.roleKey === 'doctor')

  const roles = await request('/roles', { token: adminToken })
  const receptionist = roles.payload.data.roles.find((role) => role.key === 'receptionist')
  record('D roles listed from database', roles.status === 200 && roles.payload.data.roles.length >= 6)

  const originalPermissions = receptionist.permissions
  const updatedPermissions = {
    ...originalPermissions,
    'reception.desk': ['view'],
  }
  const savePermissions = await request(`/roles/${receptionist.id}/permissions`, {
    method: 'PUT',
    token: adminToken,
    body: { permissions: updatedPermissions },
  })
  record('D role permissions saved', savePermissions.status === 200)

  await request(`/roles/${receptionist.id}/permissions`, {
    method: 'PUT',
    token: adminToken,
    body: { permissions: originalPermissions },
  })

  const visitorRole = roles.payload.data.roles.find((role) => role.key === 'visitor')
  const visitorPerms = await request(`/roles/${visitorRole.id}/permissions`, {
    method: 'PUT',
    token: adminToken,
    body: { permissions: { 'admin.users': ['view'] } },
  })
  record('Visitor cannot receive protected permissions', visitorPerms.status === 400)

  const inactive = await request(`/users/${created.id}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'inactive' },
  })
  const inactiveLogin = await request('/auth/login', {
    method: 'POST',
    body: { identifier: visitorEmail, password: 'Password1' },
  })
  record('F inactive user cannot sign in', inactive.status === 200 && inactiveLogin.status === 403)

  await request(`/users/${created.id}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'suspended' },
  })
  const suspendedLogin = await request('/auth/login', {
    method: 'POST',
    body: { identifier: visitorEmail, password: 'Password1' },
  })
  record('F suspended user cannot sign in', suspendedLogin.status === 403)

  const failed = results.filter((item) => !item.ok)
  if (failed.length) {
    console.error(`Failed ${failed.length} checks`)
    process.exit(1)
  }
  console.log(`All ${results.length} checks passed`)
} catch (error) {
  console.error(error)
  process.exit(1)
}
