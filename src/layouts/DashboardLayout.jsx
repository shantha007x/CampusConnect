import { ScanLine, Layers, Sparkles, Contact, BarChart3 } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Compass,
  FolderKanban,
  User,
  LogOut,
  Menu,
  CalendarDays,
  Bell,
  Award,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { GlassModal } from '@/components/Glass'
import { Brand, RouteContent } from './PublicLayout'
export function DashboardLayout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const links = [
    ['/dashboard/' + user.role, 'Overview', LayoutDashboard],
    ['/explore', 'Explore Programs', Compass],
    ...(user.role === 'student'
      ? []
      : [['/dashboard/programs', 'My Programs', FolderKanban]]),
    ['/dashboard/profile', 'Profile', User],
  ]
  const planned = [
    ['hub', 'Campus hub', Layers],
    ['career','Career studio',FolderKanban],
    ['assistant', 'Assistant', Sparkles],
    ['attendance', 'Attendance', ScanLine],
    ['identity', user.role === 'student' ? 'Student ID' : 'Verify ID', Contact],
    ...(user.role === 'admin' ? [['insights', 'Insights', BarChart3]] : []),
    ['calendar', 'Calendar', CalendarDays],
    ['notifications', 'Notifications', Bell],
    ['certificates', 'Certificates', Award],
  ]
  const menu = (
    <>
      <nav aria-label="Dashboard">
        {links.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} onClick={() => setOpen(false)}>
            <Icon />
            {label}
          </NavLink>
        ))}
        <div className="eyebrow mt-7 mb-2 px-3">Campus tools</div>
        {planned.map(([to, label, Icon]) => (
          <NavLink
            key={to}
            to={'/dashboard/' + to}
            onClick={() => setOpen(false)}
          >
            <Icon />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="stack mt-auto pt-6">
        <Link
          to="/dashboard/profile"
          className="row"
          onClick={() => setOpen(false)}
        >
          <span className="tile-icon">{(user.full_name?.trim()[0] || '?').toUpperCase()}</span>
          <div>
            <strong>{user.full_name}</strong>
            <div className="sub capitalize">{user.role}</div>
          </div>
        </Link>
        <Link className="btn" to="/register" onClick={() => setOpen(false)}>Register another account</Link>
        <button className="btn" onClick={logout}>
          <LogOut />
          Log out
        </button>
      </div>
    </>
  )
  return (
    <div className="dashboard">
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header className="spread">
        <Brand />
        <button
          aria-label="Menu"
          className="icon"
          onClick={() => setOpen(true)}
        >
          <Menu />
        </button>
      </header>
      <aside className="glass sidebar">
        <Brand />
        {menu}
      </aside>
      {open && (
        <GlassModal title="My dashboard" drawer onClose={() => setOpen(false)}>
          {menu}
        </GlassModal>
      )}
      <RouteContent />
      <nav className="glass mobileTabs" aria-label="Quick navigation">
        {[
          links[0],
          links[1],
          ['/dashboard/calendar', 'Calendar', CalendarDays],
          ['/dashboard/hub', 'Hub', Layers],
        ].map(([to, label, Icon]) => (
          <NavLink key={to} to={to} aria-label={label}>
            <Icon />
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
