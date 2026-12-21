import { sendSuccess } from '../utils/apiResponse.js'
import {
  createManagedRole,
  getPermissions,
  getRoleById,
  getRoles,
  removeRole,
  updateManagedRole,
  updateRolePermissions,
} from '../services/roleService.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { getRequestContext } from '../utils/requestContext.js'

export async function listRolesController(req, res) {
  const roles = await getRoles()
  return sendSuccess(res, {
    message: 'Roles retrieved.',
    data: { roles },
  })
}

export async function getRoleController(req, res) {
  const role = await getRoleById(req.params.id)
  return sendSuccess(res, {
    message: 'Role retrieved.',
    data: { role },
  })
}

export async function createRoleController(req, res) {
  const role = await createManagedRole(req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Role created.',
    data: { role },
  })
}

export async function updateRoleController(req, res) {
  const role = await updateManagedRole(req.params.id, req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Role updated.',
    data: { role },
  })
}

export async function updateRolePermissionsController(req, res) {
  const role = await updateRolePermissions(req.params.id, req.body.permissions, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Role permissions updated.',
    data: { role },
  })
}

export async function deleteRoleController(req, res) {
  const result = await removeRole(req.params.id, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Role deleted.',
    data: result,
  })
}

export async function listPermissionsController(req, res) {
  const permissions = await getPermissions()
  return sendSuccess(res, {
    message: 'Permissions retrieved.',
    data: { permissions },
  })
}
