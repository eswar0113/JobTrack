import { APPLICATION_STATUSES } from '../models/JobApplication.js'

export function buildApplicationFilter({ search, status }) {
  const filter = {}

  if (search && search.length > 100) {
    const error = new Error('Search must be 100 characters or fewer.')
    error.statusCode = 400
    throw error
  }

  if (status) {
    if (!APPLICATION_STATUSES.includes(status)) {
      const error = new Error('Status filter is not valid.')
      error.statusCode = 400
      throw error
    }
    filter.status = status
  }

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.$or = [
      { companyName: { $regex: escapedSearch, $options: 'i' } },
      { role: { $regex: escapedSearch, $options: 'i' } },
    ]
  }

  return filter
}

export function buildOwnedApplicationFilter({ search, status, userId }) {
  return {
    ...buildApplicationFilter({ search, status }),
    user: userId,
  }
}

function parseBoundedInteger(value, name, defaultValue, maximum) {
  if (value === undefined) return defaultValue
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) {
    const error = new Error(`${name} must be an integer between 1 and ${maximum}.`)
    error.statusCode = 400
    throw error
  }
  return parsed
}

export function parsePagination({ page, limit }) {
  const currentPage = parseBoundedInteger(page, 'Page', 1, 1000000)
  const pageSize = parseBoundedInteger(limit, 'Limit', 10, 100)

  return {
    page: currentPage,
    limit: pageSize,
    skip: (currentPage - 1) * pageSize,
  }
}

export function parseActivityDays(value) {
  return parseBoundedInteger(value, 'Days', 30, 90)
}

export function makeMonthlyApplicationCounts(groupedCounts, now = new Date()) {
  const countsByMonth = new Map(
    groupedCounts.map(({ _id, count }) => [_id, count]),
  )

  return Array.from({ length: 12 }, (_value, offset) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + offset, 1),
    )
    const month = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
    return { month, count: countsByMonth.get(month) || 0 }
  })
}
