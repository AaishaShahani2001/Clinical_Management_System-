import { sendSuccess } from '../utils/apiResponse.js'
import { getAuditHistory, getAuditHistoryById } from '../services/auditHistoryService.js'

export async function listAuditHistoryController(req, res) {
  const result = await getAuditHistory(req.query)
  return sendSuccess(res, {
    message: 'Audit history retrieved.',
    data: result,
  })
}

export async function getAuditHistoryController(req, res) {
  const record = await getAuditHistoryById(req.params.id)
  return sendSuccess(res, {
    message: 'Audit history record retrieved.',
    data: { record },
  })
}
