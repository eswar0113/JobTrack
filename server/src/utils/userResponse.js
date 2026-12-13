export function isProfileComplete(user) {
  return Boolean(
    user.name?.trim() &&
      user.phone?.trim() &&
      user.location?.trim() &&
      user.currentRole?.trim() &&
      user.targetRoles?.length,
  )
}

export function toPublicUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    phone: user.phone,
    location: user.location,
    currentRole: user.currentRole,
    targetRoles: user.targetRoles,
    linkedInUrl: user.linkedInUrl,
    portfolioUrl: user.portfolioUrl,
    profileComplete: isProfileComplete(user),
  }
}
