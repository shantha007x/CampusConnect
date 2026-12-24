// @vitest-environment jsdom
import { test, expect, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import api, { setSession } from './services/api'
test('student sign-up verifies session before dashboard and survives reload', async () => {
  window.scrollTo = vi.fn()
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  history.replaceState({}, '', '/register')
  setSession(null)
  const user = { role: 'student', full_name: 'Test Student', id: 'test' }
  const original = api.defaults.adapter
  const token = crypto.randomUUID()
  api.defaults.adapter = async (config) => {
    const active = config.headers['X-Campus-Session'] === token
    let data = { registrations: [], programs: [], items: [] }
    if (config.url === '/auth/me') data = { user: active ? user : null }
    else if (config.url === '/auth/register') {
      expect(JSON.parse(config.data).role).toBe('student')
      data = { user, session: token }
    } else expect(active).toBe(true)
    return { data, config, status: 200, headers: { 'content-type': 'application/json' } }
  }
  const el = document.body.appendChild(document.createElement('div'))
  let root = createRoot(el)
  const render = () =>
    root.render(
      <AuthProvider>
        <App />
      </AuthProvider>,
    )
  try {
    render()
    await vi.waitFor(() => expect(el.querySelector('[name=college]')).toBeTruthy())
    for (const role of ['faculty', 'organiser', 'admin', 'student']) {
      el.querySelector('#role-' + role).click()
      await vi.waitFor(() => expect(!!el.querySelector('[name=academic_year]')).toBe(role === 'student'))
    }
    const form = el.querySelector('[name=college]').form
    for (const [key, value] of Object.entries({
      full_name: user.full_name,
      college: 'College',
      department_name: 'AI',
      academic_year: '2',
      email: 'student@example.invalid',
      password: crypto.randomUUID(),
    }))
      form.elements.namedItem(key).value = value
    form.requestSubmit()
    await vi.waitFor(() => expect(el.textContent).toContain('Welcome, Test'), { timeout: 4000 })
    expect(location.pathname).toBe('/dashboard/student')
    expect(sessionStorage.getItem('campus.session')).toBe(token)
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/me')
        return { data: { user }, config, status: 200, headers: { 'content-type': 'application/json' } }
      throw Object.assign(new Error('Restricted'), { config, response: { status: 401 } })
    }
    await expect(api.get('/restricted')).rejects.toThrow('Restricted')
    expect(location.pathname).toBe('/dashboard/student')
    expect(el.textContent).toContain('Welcome, Test')
    root.unmount()
    root = createRoot(el)
    render()
    await vi.waitFor(() => expect(el.textContent).toContain('Welcome, Test'))
  } finally {
    root.unmount()
    el.remove()
    setSession(null)
    api.defaults.adapter = original
  }
})
