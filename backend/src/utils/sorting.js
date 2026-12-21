export function getSorting(query = {}, { allowedFields = ['createdAt'], defaultField = 'createdAt', defaultOrder = 'desc' } = {}) {
  const requested = String(query.sort || query.sortBy || defaultField)
  const field = allowedFields.includes(requested) ? requested : defaultField
  const order = String(query.order || query.sortDirection || defaultOrder).toLowerCase() === 'asc' ? 'asc' : 'desc'
  return { field, order }
}
