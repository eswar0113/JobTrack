export function getSavedApplicationSuggestions(values, currentValue = '') {
  const suggestions = new Map()

  for (const value of [...values, currentValue]) {
    if (typeof value !== 'string') continue
    const trimmed = value.trim()
    const normalized = trimmed.toLowerCase()
    if (trimmed && !suggestions.has(normalized)) {
      suggestions.set(normalized, trimmed)
    }
  }

  return [...suggestions.values()]
}

export function filterSavedApplicationSuggestions(suggestions, value) {
  const query = value.trim().toLowerCase()
  return suggestions
    .filter((suggestion) => {
      const normalized = suggestion.toLowerCase()
      return normalized !== query && (!query || normalized.includes(query))
    })
    .slice(0, 6)
}

export function formatApplicationDate(value, timeZone) {
  const options = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }
  if (timeZone) options.timeZone = timeZone
  return new Intl.DateTimeFormat(undefined, options).format(new Date(value))
}

export function toLocalDateTimeInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16)
}

export function toApplicationPayload(values) {
  return {
    ...values,
    applicationDate: values.applicationDate
      ? new Date(values.applicationDate).toISOString()
      : values.applicationDate,
    interviewDate: values.interviewDate
      ? new Date(values.interviewDate).toISOString()
      : null,
    followUpDate: values.followUpDate
      ? new Date(values.followUpDate).toISOString()
      : null,
  }
}
