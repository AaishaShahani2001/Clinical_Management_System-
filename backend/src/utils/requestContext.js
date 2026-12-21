export function getRequestContext(req = {}) {
  const forwarded = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim()
  const ip = forwarded || req.ip || req.socket?.remoteAddress || 'unknown'
  const userAgent = String(req.get?.('user-agent') || req.headers?.['user-agent'] || '').slice(0, 255) || null

  return {
    ip: String(ip).slice(0, 45),
    userAgent,
    actor: req.user || null,
  }
}

export function actorSnapshot(actor) {
  if (!actor) {
    return {
      userId: null,
      actorName: 'Unknown terminal',
      roleName: 'Unauthenticated',
    }
  }

  return {
    userId: actor.numericId || null,
    actorName: actor.name || 'Unknown user',
    roleName: actor.role || 'Unauthenticated',
  }
}
