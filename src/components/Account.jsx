import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { GraduationCap, BookOpen, CalendarDays, ShieldCheck, ArrowRight } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { messageOf } from '@/services/api'
import { LoadingSkeleton, ErrorState, Password } from './Glass'
export const roles = [
  ['student', 'Student', GraduationCap],
  ['faculty', 'Staff / Faculty', BookOpen],
  ['organiser', 'Organiser', CalendarDays],
  ['admin', 'Admin', ShieldCheck],
]
export function PersonalFields({ user = {}, role }) {
  return (
    <>
      <label htmlFor="account-full_name">
        Full name
        <input
          name="full_name"
          id="account-full_name"
          aria-label="Full name"
          placeholder="Enter your full name"
          autoComplete="name"
          className="input"
          defaultValue={user.full_name}
          minLength={2}
          maxLength={90}
          required
        />
      </label>
      <label htmlFor="account-college">
        College
        <input
          className="input"
          type="text"
          name="college"
          id="account-college"
          aria-label="College"
          autoComplete="organization"
          required
          maxLength={160}
          defaultValue={user.college || ''}
          placeholder="College name"
        />
      </label>
      <div className={['faculty', 'organiser'].includes(role) ? 'stack' : 'academic-fields'}>
        <label htmlFor="account-department_name">
          Department
          <input
            className="input"
            name="department_name"
            id="account-department_name"
            aria-label="Department"
            required
            maxLength={120}
            defaultValue={user.department_name || ''}
            placeholder="Department name"
          />
        </label>
        {!['faculty', 'organiser'].includes(role) && <label htmlFor="account-academic_year">
          Academic year
          <select
            name="academic_year"
            id="account-academic_year"
            aria-label="Academic year"
            required={role === 'student'}
            className="input"
            defaultValue={user.academic_year || ''}
          >
            <option value="">{!role || role === 'student' ? 'Select year' : 'Not applicable'}</option>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                Year {n}
              </option>
            ))}
          </select>
        </label>}
      </div>
    </>
  )
}
export function Account({ create = false }) {
  const { user, isLoading, login, register, error, retry } = useAuth()
  const [entered, setEntered] = useState(null)
  const { state } = useLocation()
  const [pending, P] = useState(false)
  const [role, R] = useState(state?.role || (create ? 'student' : '')),
    [email, setEmail] = useState(state?.email || ''),
    [message, M] = useState(''),
    [busy, B] = useState(false)
  if (isLoading) return <LoadingSkeleton />
  if (error) return <ErrorState error={error} retry={retry} />
  if (user && (entered === user.id || (!create && !state?.switchAccount))) return <Navigate to={'/dashboard/' + user.role} replace />
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!role) return M('Choose your role first.')
    const form = e.currentTarget
    const invalid = Array.from(form.elements).find((field) => field.willValidate && !field.validity.valid)
    if (invalid) {
      const name =
        invalid.getAttribute('aria-label') || invalid.labels?.[0]?.textContent?.trim() || invalid.name
      M(name + ' — ' + invalid.validationMessage)
      invalid.focus()
      return
    }
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    if (create && fields.password.trim().length < 10) {
      M('Password must contain at least 10 characters.')
      form.elements.namedItem('password').focus()
      return
    }
    B(true)
    M('')
    try {
      const result = await (create ? register : login)({
        ...fields,
        role,
      })
      if (result.pending) {
        P(true)
        M('Request received. An administrator must approve this role before you can log in.')
      } else if (result.sessionFailed) {
        M(
          'Your account exists, but this session could not be confirmed. Open this site in your browser and log in with the same email.',
        )
      } else setEntered(result.user.id)
    } catch (err) {
      M(messageOf(err))
    } finally {
      B(false)
    }
  }
  return (
    <div className="wrap page auth-area">
      <section className="glass auth-box">
        <div className="auth-art">
          <h2>
            One Campus.
            <br />
            Every Opportunity.
          </h2>
        </div>
        <div className="panel stack">
          <div className="eyebrow">CampusConnect · 3.0</div>
          <h1>{create ? 'Create account' : 'Welcome back'}</h1>
          {create && user && (
            <p>
              Signed in as {user.full_name}. Registering an active account will switch dashboards.{' '}
              <Link className="link" to="/dashboard">
                Return to dashboard
              </Link>
            </p>
          )}
          <form
            noValidate
            className="stack"
            onSubmit={submit}
            aria-label={create ? 'Create account' : 'Log in'}
            aria-busy={busy}
          >
            <fieldset className="stack" disabled={busy}>
              <legend>Choose your role</legend>
              <div className="role-grid">
                {roles.map(([k, l, Icon]) => (
                  <label key={k} htmlFor={'role-' + k}>
                    <input
                      type="radio"
                      id={'role-' + k}
                      aria-label={l}
                      name="role"
                      required
                      value={k}
                      checked={role === k}
                      onChange={() => {
                        R(k)
                        P(false)
                        M('')
                      }}
                    />
                    <Icon aria-hidden="true" />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
            {(create || role) && !pending && (
              <>
                {!create && <small>Use the email and password you registered for this role.</small>}
                {create && <PersonalFields role={role} />}
                <label htmlFor="account-email">
                  Email ID
                  <input
                    className="input"
                    name="email"
                    defaultValue={state?.email || ''}
                    onChange={(event) => setEmail(event.target.value)}
                    id="account-email"
                    aria-label="Email ID"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    placeholder="Enter your email"
                    maxLength={254}
                    required
                  />
                </label>
                <Password label="Password" name="password" create={create} />
                {create && (
                  <small id="password-help">
                    Use 10–128 characters. If you already registered, your original password signs you in
                    without changing your profile.
                  </small>
                )}
                {create && role && role !== 'student' && <small>This role requires approval.</small>}
                {message && <p role="alert">{message}</p>}
                <button type="submit" className="btn primary" disabled={busy}>
                  {busy ? 'Please wait…' : create ? 'Sign up' : 'Log in'}
                  <ArrowRight aria-hidden="true" />
                </button>
              </>
            )}
          </form>
          {pending && <p role="status">{message}</p>}
          <Link className="link" to={create ? '/login' : '/register'} state={{ role, email, switchAccount: create }}>
            {create ? 'Already registered? Log in' : 'Sign up for this role'}
          </Link>
        </div>
      </section>
    </div>
  )
}
