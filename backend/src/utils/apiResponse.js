export function sendSuccess(res, { statusCode = 200, message = 'Operation completed', data = {} } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  })
}

export function sendError(res, { statusCode = 500, message = 'Request failed', errors = [] } = {}) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  })
}
