import axios from 'axios'

export { getApiErrorMessage, isUnauthorized } from './errors.js'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
})

export async function registerAccount(credentials) {
  const { data } = await api.post('/auth/register', credentials)
  return data.message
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

export async function fetchApplications({
  search = '',
  status = '',
  page = 1,
  limit = 10,
} = {}) {
  const { data } = await api.get('/applications', {
    params: {
      search: search || undefined,
      status: status || undefined,
      page,
      limit,
    },
  })
  return data
}

export async function fetchApplicationStats() {
  const { data } = await api.get('/applications/stats')
  return data
}

export async function fetchApplicationSuggestions() {
  const { data } = await api.get('/applications/suggestions')
  return data.suggestions
}

export async function fetchUpcomingActivities(days = 30) {
  const { data } = await api.get('/applications/upcoming', { params: { days } })
  return data.activities
}

export async function addApplicationActivity(id, note) {
  const { data } = await api.post(`/applications/${id}/activities`, {
    type: 'note_added',
    note,
  })
  return data.activity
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
