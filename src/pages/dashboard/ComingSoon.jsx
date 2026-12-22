import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { EmptyState } from '@/components/Glass'
export function ComingSoon({ title, release, description }) {
  return (
    <div className="stack max-w-xl mx-auto mt-10">
      <h1>{title}</h1>
      <EmptyState title="Not yet available">
        <div className="row">
          <Clock />
          Planned for {release}
        </div>
        <p>{description}</p>
        <Link to="/dashboard" className="btn">
          Back to dashboard
        </Link>
      </EmptyState>
    </div>
  )
}
