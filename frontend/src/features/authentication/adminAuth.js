import { signInPortalWithApi } from './portalAuth.js'
import { ROLES } from '../../utils/roles.js'

export async function signInAdmin({ identifier, password, remember }) {
  const result = await signInPortalWithApi({ identifier, password, remember })

  if (!result.ok) {
    return result
  }

  if (result.session?.role !== ROLES.CLINIC_ADMINISTRATOR) {
    return {
      ok: false,
      message: 'This account cannot open the Admin portal.',
    }
  }

  return result
}
