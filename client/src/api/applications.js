import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
})

export async function registerAccount(credentials) {
  const { data } = await api.post('/auth/register', credentials)
  return data.user
}

export async function loginAccount(credentials) {
  const { data } = await api.post('/auth/login', credentials)
  return data.user
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me')
  return data.user
}

export async function logoutAccount() {
  await api.post('/auth/logout')
}

export async function fetchProfile() {
  const { data } = await api.get('/profile')
  return data.profile
}

export async function saveProfile(profile) {
  const { data } = await api.put('/profile', profile)
  return data.profile
}

export async function fetchApplications({ search = '', status = '' } = {}) {
  const { data } = await api.get('/applications', {
    params: { search: search || undefined, status: status || undefined },
  })
  return data.applications
}

export async function fetchApplicationStats() {
  const { data } = await api.get('/applications/stats')
  return data
}

export async function createApplication(application) {
  const { data } = await api.post('/applications', application)
  return data.application
}

export async function updateApplication(id, application) {
  const { data } = await api.patch(`/applications/${id}`, application)
  return data.application
}

export async function updateApplicationStatus(id, status) {
  const { data } = await api.patch(`/applications/${id}/status`, { status })
  return data.application
}

export async function removeApplication(id) {
  await api.delete(`/applications/${id}`)
}

export function getApiErrorMessage(error) {
  return (
    error.response?.data?.message ||
    'Could not reach JobTrack. Check that the API server is running and try again.'
  )
}

export function isUnauthorized(error) {
  return error.response?.status === 401
}
