import { sendSuccess } from '../utils/apiResponse.js'
import { getAuditLogById, getAuditLogs } from '../services/auditLogService.js'

export async function listAuditLogsController(req, res) {
  const result = await getAuditLogs(req.query)
  return sendSuccess(res, {
    message: 'Audit logs retrieved.',
    data: result,
  })
}

export async function getAuditLogController(req, res) {
  const record = await getAuditLogById(req.params.id)
  return sendSuccess(res, {
    message: 'Audit log record retrieved.',
    data: { record },
  })
}
