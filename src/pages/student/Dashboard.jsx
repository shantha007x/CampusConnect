import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Compass, Clock, CalendarDays, CheckCircle2, BookOpen, ArrowUpRight, User } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useData } from '@/services/useData'
import { available, when } from '@/services/programs'
import { Heading, Stats, Data, EmptyState, Badge } from '@/components/Glass'
import { Programs } from '@/components/Catalog'
export function StudentDashboard() {
  const { user } = useAuth()
  const query = useData('/registrations/my', '/programs?sort=upcoming')
  const [tab, set] = useState('All')
  return (
    <>
      <div className="eyebrow mb-3">Student dashboard</div>
      <Heading
        title={'Welcome, ' + user.full_name.split(' ')[0]}
        detail={[user.department?.name, user.academic_year && 'Year ' + user.academic_year]
          .filter(Boolean)
          .join(' · ')}
      >
        <div className="actions">
          <Link className="btn primary" to="/explore">
            <Compass />
            Explore programs
          </Link>
          <Link className="btn" to="/dashboard/profile">
            <User />
            My profile
          </Link>
        </div>
      </Heading>
      <Data query={query}>
        {({ registrations, programs }) => {
          const registered = registrations.filter((r) => r.status === 'registered')
          const waiting = registrations.filter((r) => r.status === 'waitlisted')
          const upcoming = registered.filter((r) => Date.parse(r.start_date) > Date.now())
          const open = programs.filter((p) => available(p))
          const unjoined = open.filter((p) => !registrations.some((r) => r.program_id === p.id))
          const lists = {
            All: registrations,
            Upcoming: upcoming,
            Registered: registered,
            Waitlisted: waiting,
          }
          return (
            <div className="stack">
              <Stats
                items={[
                  ['Registered', registered.length, CheckCircle2],
                  ['Waitlisted', waiting.length, Clock],
                  ['Upcoming', upcoming.length, CalendarDays],
                  ['Open programs', open.length, BookOpen],
                ]}
              />
              <div className="spread mt-5">
                <h2>My registrations</h2>
                <div className="actions">
                  {Object.keys(lists).map((key) => (
                    <button key={key} className="btn tab" aria-pressed={tab === key} onClick={() => set(key)}>
                      {key}
                    </button>
                  ))}
                </div>
              </div>
              <div className="stack enter" key={tab}>
                {lists[tab].length ? (
                  [...lists[tab]]
                    .sort((a, b) => Date.parse(a.start_date) - Date.parse(b.start_date))
                    .map((r) => (
                      <Link to={'/programs/' + r.program_id} className="panel spread" key={r.id}>
                        <div>
                          <h3>{r.program_title}</h3>
                          <p className="sub mt-2">
                            {[when(r.start_date), r.format, r.venue].filter(Boolean).join(' · ')}
                          </p>
                          <small>{r.department_name}</small>
                        </div>
                        <div className="row">
                          <Badge status={r.status} />
                          <ArrowUpRight />
                        </div>
                      </Link>
                    ))
                ) : (
                  <EmptyState title={tab === 'All' ? 'No registrations yet' : 'No programs in this view'}>
                    <Link to="/explore" className="link">
                      Find a program
                    </Link>
                  </EmptyState>
                )}
              </div>
              <div className="spread mt-5">
                <h2>Open for registration</h2>
                <Link className="link" to="/explore">
                  Explore all
                  <ArrowUpRight />
                </Link>
              </div>
              {unjoined.length ? (
                <Programs programs={unjoined.slice(0, 6)} />
              ) : (
                <p>No other programs are open right now.</p>
              )}
            </div>
          )
        }}
      </Data>
    </>
  )
}
