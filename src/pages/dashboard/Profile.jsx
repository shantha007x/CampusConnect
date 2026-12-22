import { useState } from 'react'
import { PersonalFields } from '@/components/Account'
import { useAuth } from '@/context/AuthContext'
import { messageOf } from '@/services/api'
export function Profile() {
  const { user, updateProfile } = useAuth(),
    [info, set] = useState('')
  return (
    <form
      className="panel stack"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          await updateProfile(Object.fromEntries(new FormData(e.target)))
          set('Profile saved.')
        } catch (err) {
          set(messageOf(err))
        }
      }}
    >
      <h1>My profile</h1>
      <p>
        {user.email} · {user.role}
      </p>
      <PersonalFields user={user} role={user.role} />
      <button className="btn primary">Save changes</button>
      <p role="status">{info}</p>
    </form>
  )
}
