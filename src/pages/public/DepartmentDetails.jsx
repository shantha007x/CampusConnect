import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, Users } from 'lucide-react'
import { Data, Stats } from '@/components/Glass'
import { Programs } from '@/components/Catalog'
import { useData } from '@/services/useData'
export function DepartmentDetails() {
  const id = encodeURIComponent(useParams().id)
  const query = useData('/departments/' + id, '/programs?department=' + id)
  return (
    <div className="wrap page stack">
      <Link className="link justify-self-start" to="/departments">
        <ArrowLeft />
        All departments
      </Link>
      <Data query={query}>
        {({ department: d, programs }) => (
          <>
            <article className="panel glass stack">
              <div className="eyebrow">{d.code}</div>
              <h1>{d.name}</h1>
              {d.description && <p>{d.description}</p>}
              {d.head_name && <p>Department head · {d.head_name}</p>}
            </article>
            <Stats
              items={[
                ['Faculty', d.faculty_count, Users],
                ['Students', d.student_count, GraduationCap],
                ['Published programs', d.program_count, BookOpen],
              ]}
            />
            <div className="spread mt-6">
              <h2>Department programs</h2>
              <Link className="link" to={'/explore?department=' + id}>
                Explore department
                <ArrowRight />
              </Link>
            </div>
            <Programs programs={programs} />
          </>
        )}
      </Data>
    </div>
  )
}
