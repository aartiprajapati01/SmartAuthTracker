export function extractError(err, fallback = 'Something went wrong. Please try again.') {
  const detail = err.response?.data?.detail
  if (!detail) return fallback
  if (Array.isArray(detail)) return detail.map(d => d.msg).join(', ')
  return String(detail)
}
