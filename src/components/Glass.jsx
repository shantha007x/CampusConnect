import { useEffect, useRef, useId, useState, createContext, useContext } from 'react'
import { CheckCircle2, AlertCircle, Inbox, X, Eye, EyeOff } from 'lucide-react'
export function ErrorState({ error, retry }) {
  return (
    <div role="alert" className="notice stack">
      <div className="row">
        <AlertCircle />
        {error}
      </div>
      {retry && (
        <button className="btn justify-self-start" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  )
}
export function EmptyState({ title, children }) {
  return (
    <section className="panel text-center stack justify-items-center">
      <span className="tile-icon">
        <Inbox />
      </span>
      <h3>{title}</h3>
      {children}
    </section>
  )
}
export function LoadingSkeleton() {
  return (
    <div className="stack" role="status">
      <span className="sr-only">Loading…</span>
      <div className="skeleton" />
      <div className="skeleton" />
    </div>
  )
}
export function Data({ query, children }) {
  return query.loading ? (
    <LoadingSkeleton />
  ) : query.error ? (
    <ErrorState error={query.error} retry={query.reload} />
  ) : (
    children(query.data)
  )
}
export function GlassModal({ title, children, onClose, drawer = false, busy = false }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])
  return (
    <dialog
      className={'modal ' + (drawer ? 'drawer' : '')}
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) {
          const r = ref.current.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose()
        }
      }}
    >
      <div className="spread mb-5">
        <h2 id={id} className="text-xl">
          {title}
        </h2>
        <button className="icon" disabled={busy} aria-label="Close" onClick={onClose}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
const ToastContext = createContext(null)
export function ToastProvider({ children }) {
  const [toast, show] = useState(null)
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => show(null), 4200)
    return () => clearTimeout(timer)
  }, [toast])
  return (
    <ToastContext.Provider value={(text) => show({ text })}>
      {children}
      <div role="status" aria-live="polite">
        {toast && (
          <div className="glass toast">
            <CheckCircle2 className="text-green-300" />
            {toast.text}
            <button aria-label="Dismiss" onClick={() => show(null)}>
              <X />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
export const useToast = () => useContext(ToastContext)
export function Password({ label, name, create = false }) {
  const [shown, setShown] = useState(false)
  const id = useId()
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="password">
        <input
          className="input"
          type={shown ? 'text' : 'password'}
          name={name}
          id={id}
          aria-label={label}
          aria-describedby={create ? 'password-help' : undefined}
          placeholder={create ? 'Create a password' : 'Enter your password'}
          required
          minLength={create ? 10 : 1} maxLength={128}
          autoComplete={create ? 'new-password' : 'current-password'}
        />
        <button
          type="button"
          aria-label={(shown ? 'Hide ' : 'Show ') + label.toLowerCase()}
          aria-controls={id}
          onClick={() => setShown(!shown)}
        >
          {shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}
export function Badge({ status }) {
  const tone = ['registered', 'Registration open', 'Ongoing'].includes(status)
    ? 'good'
    : ['Submitted', 'waitlisted'].includes(status)
      ? 'wait'
      : status === 'Rejected'
        ? 'bad'
        : ''
  return <span className={'badge ' + tone}>{status}</span>
}
export function Stats({ items, className = '' }) {
  return (
    <div className={'stats ' + className}>
      {items.map(([label, value, Icon]) => (
        <div className="stat row panel" key={label}>
          <span className="tile-icon">
            <Icon />
          </span>
          <div>
            <strong key={value}>{(value ?? 0).toLocaleString()}</strong>
            <small>{label}</small>
          </div>
        </div>
      ))}
    </div>
  )
}
export function Heading({ title, detail, children }) {
  return (
    <div className="spread section-head">
      <div>
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
      </div>
      {children}
    </div>
  )
}
export function Reveal({ children }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!window.IntersectionObserver) return
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        e.target.classList.add('enter')
        observer.disconnect()
      }
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return <section ref={ref}>{children}</section>
}
