import { useState } from 'react'
import { PersonalFields } from '@/components/Account'
import { useAuth } from '@/context/AuthContext'
import { messageOf } from '@/services/api'
export function Profile() {
  const { user, updateProfile } = useAuth(),
    [info, set] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <form
      className="panel stack"
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        setBusy(true)
        set('')
        setError('')
        try {
          await updateProfile(Object.fromEntries(new FormData(e.target)))
          set('Profile saved.')
        } catch (err) {
          setError(messageOf(err))
        } finally {
          setBusy(false)
        }
      }}
    >
      <h1>My profile</h1>
      <p>
        {user.email} · {user.role}
      </p>
      <PersonalFields user={user} role={user.role} />
      <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      {error && <p role="alert">{error}</p>}
      {info && <p role="status">{info}</p>}
    </form>
  )
}
