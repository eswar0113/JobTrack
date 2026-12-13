import { APPLICATION_STATUSES } from '../models/JobApplication.js'

export function buildApplicationFilter({ search, status }) {
  const filter = {}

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
