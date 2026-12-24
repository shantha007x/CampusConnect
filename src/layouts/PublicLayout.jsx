import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Menu, LogOut, ArrowUpRight, LayoutDashboard, Search } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { GlassModal, ErrorState } from '@/components/Glass'
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="CampusConnect home">
      <img src="/mark.svg" alt="" width="41" height="41" />
      CampusConnect
    </Link>
  )
}
export function RouteContent() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <main id="main" tabIndex={-1} className="enter" key={pathname}>
      <Outlet />
    </main>
  )
}
const links = [
  ['/', 'Home'],
  ['/explore', 'Explore Programs'],
  ['/departments', 'Departments'],
  ['/help', 'Help'],
]
export function PublicLayout() {
  const { isAuthenticated, logout, isLoading, error, retry } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [modal, setModal] = useState('')
  const close = () => setModal('')
  const nav = (
    <nav aria-label="Main navigation">
      {links.map(([to, text]) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={close}>
          {text}
        </NavLink>
      ))}
    </nav>
  )
  const actions = isLoading ? (
    <span role="status">Signing in…</span>
  ) : isAuthenticated ? (
    <>
      <Link className="btn primary" to="/dashboard" onClick={close}>
        <LayoutDashboard />
        Dashboard
      </Link>
      <button className="icon" aria-label="Log out" onClick={logout}>
        <LogOut />
      </button>
    </>
  ) : (
    <>
      <Link to="/login" onClick={close} className="btn login-link">
        Log in
      </Link>
      <Link to="/register" onClick={close} className="btn primary">
        Sign up <ArrowUpRight />
      </Link>
    </>
  )
  const isAuthPage = pathname === '/login' || pathname === '/register'
  return (
    <div className={pathname === '/' ? 'home' : isAuthPage ? 'public-space-mode' : ''}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="wrap bar">
        <div className="glass navbar">
          <Brand />
          {nav}
          <div className="row">
            <button
              className="icon plain"
              aria-label="Search programs"
              onClick={() => setModal('Search programs')}
            >
              <Search />
            </button>
            <div className="row desktop-actions">{actions}</div>
            <button
              className="icon mobile-button"
              aria-label="Menu"
              aria-expanded={!!modal}
              onClick={() => setModal('Menu')}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      {modal && (
        <GlassModal title={modal} drawer={modal === 'Menu'} onClose={close}>
          {modal === 'Menu' ? (
            <div className="stack">
              {nav}
              <div className="actions">{actions}</div>
            </div>
          ) : (
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                const q = event.currentTarget.elements.search.value.trim()
                navigate('/explore' + (q ? '?q=' + encodeURIComponent(q) : ''))
                close()
              }}
            >
              <label>
                Title, category or department
                <input
                  type="search"
                  name="search"
                  className="input"
                  maxLength={160}
                  placeholder="Try Python"
                  autoFocus
                />
              </label>
              <button className="btn primary">Search</button>
            </form>
          )}
        </GlassModal>
      )}
      {error && (
        <div className="wrap mt-4">
          <ErrorState error={error} retry={retry} />
        </div>
      )}
      <RouteContent />
      <footer className="wrap">
        <div className="spread">
          <Brand />
          <nav className="actions" aria-label="Footer">
            {links.slice(1).map(([to, label]) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="spread mt-5">
          <small>One Campus. Every Opportunity. One Connected Platform.</small>
          <small>© {new Date().getFullYear()} CampusConnect</small>
        </div>
      </footer>
    </div>
  )
}
