// Date helpers. A date-only "YYYY-MM-DD" string is parsed by `new Date()` as UTC
// midnight, which shows as the previous day west of Greenwich, so parse it as local.
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseLocalDate(value) {
  if (!value) return null
  const match = DATE_ONLY.exec(value)
  const date = match ? new Date(+match[1], +match[2] - 1, +match[3]) : new Date(value)
  return isNaN(date.getTime()) ? null : date
}

export function formatLocalDate(value, locale = 'en-US', options, fallback = '-') {
  const date = parseLocalDate(value)
  return date ? date.toLocaleDateString(locale, options) : fallback
}
