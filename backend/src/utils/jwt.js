import jwt from 'jsonwebtoken'
import env from '../config/env.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { createError } from './appError.js'

export function signToken(payload) {
  if (!env.jwtSecret) {
    throw createError('JWT_SECRET is not configured.', HTTP_STATUS.INTERNAL_SERVER_ERROR)
  }

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  })
}

export function verifyToken(token) {
  if (!env.jwtSecret) {
    throw createError('JWT_SECRET is not configured.', HTTP_STATUS.INTERNAL_SERVER_ERROR)
  }

  try {
    return jwt.verify(token, env.jwtSecret)
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw createError('Authentication token has expired.', HTTP_STATUS.UNAUTHORIZED)
    }
    throw createError('Invalid authentication token.', HTTP_STATUS.UNAUTHORIZED)
  }
}
