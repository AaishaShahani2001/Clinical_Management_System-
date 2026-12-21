import { isProduction } from '../config/env.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { MESSAGES } from '../constants/messages.js'
import logger from '../utils/logger.js'
import { sendError } from '../utils/apiResponse.js'

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: HTTP_STATUS.NOT_FOUND,
    message: MESSAGES.ROUTE_NOT_FOUND,
    errors: [],
  })
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  let statusCode = err.statusCode || err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
  let message = err.message || MESSAGES.INTERNAL_ERROR
  const errors = Array.isArray(err.errors) ? err.errors : []

  if (err.code === 'P2002') {
    statusCode = HTTP_STATUS.CONFLICT
    message = 'A record with those unique details already exists.'
  }

  const isServerError = statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR
  if (isServerError && isProduction) {
    message = MESSAGES.INTERNAL_ERROR
  }

  logger.error(err.message || MESSAGES.INTERNAL_ERROR, {
    statusCode,
    path: req.originalUrl,
    method: req.method,
  })

  return sendError(res, {
    statusCode,
    message: isServerError && isProduction ? MESSAGES.INTERNAL_ERROR : message,
    errors,
  })
}
