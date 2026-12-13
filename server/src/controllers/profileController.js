import User from '../models/User.js'
import { toPublicUser } from '../utils/userResponse.js'

const profileFields = [
  'name',
  'phone',
  'location',
  'currentRole',
  'targetRoles',
  'linkedInUrl',
  'portfolioUrl',
]

function getProfileUpdates(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const error = new Error('Request body must be a JSON object.')
    error.statusCode = 400
    throw error
  }

  return Object.fromEntries(
    profileFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]]),
  )
}

function validateCompletedProfile(profile) {
  const requiredFields = ['name', 'phone', 'location', 'currentRole']
  const hasRequiredFields = requiredFields.every(
    (field) => typeof profile[field] === 'string' && profile[field].trim(),
  )
  const targetRoles = profile.targetRoles
  const hasTargetRoles =
    Array.isArray(targetRoles) &&
    targetRoles.length > 0 &&
    targetRoles.every((role) => typeof role === 'string' && role.trim())

  if (!hasRequiredFields || !hasTargetRoles) {
    const error = new Error(
      'Name, phone, location, current role, and at least one target role are required.',
    )
    error.statusCode = 400
    throw error
  }
}

export function getProfile(req, res) {
  return res.json({ profile: toPublicUser(req.user) })
}

export async function updateProfile(req, res) {
  const updates = getProfileUpdates(req.body)
  const candidateProfile = {
    ...req.user.toObject(),
    ...updates,
  }
  validateCompletedProfile(candidateProfile)

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  })
  return res.json({ profile: toPublicUser(user) })
}
