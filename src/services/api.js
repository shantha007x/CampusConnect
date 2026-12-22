import axios from 'axios'
const api = axios.create({
  baseURL: '/api',
  timeout: 18000,
  headers: { 'X-Campus': '1' },
})
export const messageOf = (e) => e.response?.data?.message || 'Unable to reach CampusConnect. Try again.'
api.interceptors.response.use(
  (res) => {
    if (!res.headers['content-type']?.includes('application/json')) throw Error('Invalid API response')
    return res
  },
  (e) => Promise.reject(e),
)
let session
export function getSession() {
  if (session !== undefined) return session
  try {
    return sessionStorage.getItem('campus.session')
  } catch {
    return null
  }
}
export function setSession(value) {
  session = value
  try {
    if (value) sessionStorage.setItem('campus.session', value)
    else sessionStorage.removeItem('campus.session')
  } catch {
    console.warn('Session storage unavailable. Session lasts until reload.')
  }
}
api.interceptors.request.use((config) => {
  const token = getSession()
  if (token) config.headers['X-Campus-Session'] = token
  return config
})
export default api
