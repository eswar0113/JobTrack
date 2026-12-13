export function getApiErrorMessage(error) {
  return (
    error.response?.data?.message ||
    'Could not reach JobTrack. Check that the API server is running and try again.'
  )
}

export function isUnauthorized(error) {
  return error.response?.status === 401
}
