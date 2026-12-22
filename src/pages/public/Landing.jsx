import Orbital from '../../Orbit'
import { Link } from 'react-router-dom'
import { ArrowRight, Building2, CalendarDays, Users, Layers, Orbit, Compass, Sparkles } from 'lucide-react'
import { useData } from '@/services/useData'
import { useAuth } from '@/context/AuthContext'
import { available, seats } from '@/services/programs'
import { Data, Stats, Reveal } from '@/components/Glass'
import { Programs, Departments } from '@/components/Catalog'
export function Landing() {
  const query = useData('/programs?sort=upcoming', '/departments', '/categories')
  const { user } = useAuth()
  return (
    <>
      <section className="hero">
        <Orbital/>
        <div className="wrap">
          <div className="hero-copy">
            <div className="eyebrow">
              <Orbit />
              One Connected Platform
            </div>
            <h1>
              One Campus.
              <br />
              <span>Every Opportunity.</span>
            </h1>
            <p>
              Discover workshops, bootcamps and events across your campus. Find your next opportunity and
              reserve your place.
            </p>
            <div className="actions">
              <Link to="/explore" className="btn primary">
                <Compass />
                Explore Programs
                <ArrowRight />
              </Link>
              <Link to="/departments" className="btn glass">
                <Building2 />
                Departments
              </Link>
            </div>
          </div>
        </div>
      </section>
      <div className="wrap landing-content">
        <Data query={query}>
          {({ programs, departments, categories }) => {
            const open = programs.filter((p) => available(p))
            const featured =
              open.length >= 3
                ? open.slice(0, 3)
                : [...open, ...programs.filter((p) => !open.includes(p))].slice(0, 3)
            return (
              <>
                <Stats
                  className="glass ribbon"
                  items={[
                    ['Departments', departments.length, Building2],
                    ['Open programs', open.length, CalendarDays],
                    ['Available seats', open.reduce((n, p) => n + seats(p), 0), Users],
                    ['Categories', categories.length, Layers],
                  ]}
                />
                <Reveal>
                  <div className="spread section-head">
                    <h2 className="row">
                      <Sparkles className="text-lavender" />
                      Featured programs
                    </h2>
                    <Link className="link" to="/explore">
                      View all programs
                      <ArrowRight />
                    </Link>
                  </div>
                  <Programs programs={featured} />
                </Reveal>
                <Reveal>
                  <div className="spread section-head">
                    <h2>Department highlights</h2>
                    <Link className="link" to="/departments">
                      All departments
                      <ArrowRight />
                    </Link>
                  </div>
                  {departments.length ? (
                    <Departments
                      list={[...departments].sort((a, b) => b.program_count - a.program_count).slice(0, 3)}
                    />
                  ) : (
                    <p>Departments will appear here when added.</p>
                  )}
                </Reveal>
              </>
            )
          }}
        </Data>
        <Reveal>
          <div className="panel stack">
            <h2>How CampusConnect works</h2>
            <div className="tiles">
              {[
                ['Discover', 'Search by subject or department and compare dates, venues and eligibility.'],
                [
                  'Register',
                  'Reserve a seat or join the waitlist. Check your dashboard for changes and cancel before the program starts.',
                ],
                [
                  'Organise',
                  'Faculty and organisers can plan sessions in their department and send drafts for admin approval.',
                ],
              ].map(([title, body]) => (
                <div key={title}>
                  <h3 className="mb-2">{title}</h3>
                  <p className="sub">{body}</p>
                </div>
              ))}
            </div>
            <div className="actions">
              {user ? (
                <Link className="btn primary" to="/dashboard">
                  My dashboard
                </Link>
              ) : (
                <>
                  <Link className="btn primary" to="/register">
                    Create account
                  </Link>
                  <Link className="btn" to="/login">
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </>
  )
}
