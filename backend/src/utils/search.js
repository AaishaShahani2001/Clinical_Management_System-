export function getSearchTerm(query = {}) {
  return String(query.search || query.q || '').trim()
}
