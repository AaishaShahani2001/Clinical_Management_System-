import { HTTP_STATUS } from '../constants/httpStatus.js'
import { MESSAGES } from '../constants/messages.js'

/**
 * Request validation placeholder.
 * Route-level validators will plug into this middleware later.
 */
export function validateRequest(validator) {
  return function validateRequestMiddleware(req, res, next) {
    if (typeof validator !== 'function') {
      return next()
    }

    const result = validator(req)

    if (result?.valid === false) {
      const error = new Error(result.message || MESSAGES.VALIDATION_FAILED)
      error.statusCode = HTTP_STATUS.UNPROCESSABLE_ENTITY
      error.errors = result.errors || []
      return next(error)
    }

    return next()
  }
}
