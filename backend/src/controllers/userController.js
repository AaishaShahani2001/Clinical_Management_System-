import { sendSuccess } from '../utils/apiResponse.js'
import {
  assignUserRole,
  createManagedUser,
  getUserById,
  getUsers,
  removeUser,
  updateManagedUser,
  updateUserStatus,
} from '../services/userService.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { getRequestContext } from '../utils/requestContext.js'

export async function listUsersController(req, res) {
  const users = await getUsers()
  return sendSuccess(res, {
    message: 'Users retrieved.',
    data: { users },
  })
}

export async function getUserController(req, res) {
  const user = await getUserById(req.params.id)
  return sendSuccess(res, {
    message: 'User retrieved.',
    data: { user },
  })
}

export async function createUserController(req, res) {
  const user = await createManagedUser(req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'User created.',
    data: { user },
  })
}

export async function updateUserController(req, res) {
  const user = await updateManagedUser(req.params.id, req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'User updated.',
    data: { user },
  })
}

export async function assignRoleController(req, res) {
  const user = await assignUserRole(req.params.id, req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Role assigned.',
    data: { user },
  })
}

export async function updateStatusController(req, res) {
  const user = await updateUserStatus(req.params.id, req.body.status, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Account status updated.',
    data: { user },
  })
}

export async function deleteUserController(req, res) {
  const result = await removeUser(req.params.id, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'User deleted.',
    data: result,
  })
}
