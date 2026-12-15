import { ROLES } from '../../utils/roles.js'

/**
 * Temporary development admin account.
 * This is not production security. Delete this file when admin login
 * is handled by the backend API.
 */
export const temporaryAdminAccount = {
  email: 'admin@fuchsius.com',
  username: 'admin',
  password: 'Admin@12345',
  name: 'Dr. Sarah Jenkins',
  role: ROLES.CLINIC_ADMINISTRATOR,
}
