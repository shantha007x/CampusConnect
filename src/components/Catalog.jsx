import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, MapPin, Users, Building2 } from 'lucide-react'
import { Badge, EmptyState } from './Glass'
import { when, seats, available } from '@/services/programs'
export function Art({ p }) {
  const topic = p.title + ' ' + p.category_name
  const type = /data science|machine learning|artificial|\bai\b/i.test(topic)
    ? 'data'
    : /robot|technical|electronic/i.test(topic)
      ? 'tech'
      : /code|coding|development|software|web|python|hackathon/i.test(topic)
        ? 'web'
        : /placement|career|symposium|conference|research/i.test(topic)
          ? 'talk'
          : 'general'
  return <div aria-hidden="true" className={'art ' + type} />
}
export function Programs({ programs, children }) {
  if (!programs.length) return <EmptyState title="No programs found">{children}</EmptyState>
  return (
    <div className="tiles">
      {programs.map((p) => (
        <Link key={p.id} className="card program" to={'/programs/' + p.id}>
          <div className="cover">
            <Art p={p} />
            <span className="tag">{p.category_name}</span>
            <span className="go">
              <ArrowUpRight />
            </span>
          </div>
          <div className="stack grow p-5">
            <div>
              <div className="sub mb-2">
                {p.department_code} · {p.format}
              </div>
              <h3>{p.title}</h3>
            </div>
            <div className="mt-auto">
              <div className="meta">
                <span>
                  <CalendarDays />
                  {when(p.start_date)}
                </span>
              </div>
              {p.venue && (
                <div className="meta mt-2">
                  <span>
                    <MapPin />
                    {p.venue}
                  </span>
                </div>
              )}
            </div>
            <div className="spread pt-4 border-t border-white/10">
              <Badge status={p.status} />
              <small className="row">
                <Users />
                {available(p)
                  ? seats(p)
                    ? seats(p) + ' seats left'
                    : 'Waitlist'
                  : p.registered_count + ' registered'}
              </small>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}
export function Departments({ list }) {
  return (
    <div className="tiles">
      {list.map((d) => (
        <Link className="card panel gap-4" key={d.id} to={'/departments/' + d.id}>
          <div className="spread">
            <div className="row">
              <span className="tile-icon">
                <Building2 />
              </span>
              <strong>{d.code}</strong>
            </div>
            <ArrowUpRight />
          </div>
          <h3>{d.name}</h3>
          {d.description && <p className="sub">{d.description}</p>}
          <div className="meta mt-auto">
            <span>{d.program_count} programs</span>
            <span>{d.faculty_count} faculty</span>
            <span>{d.student_count} students</span>
          </div>
        </Link>
      ))}
    </div>
  )
}
