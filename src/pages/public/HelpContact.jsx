import { useState } from 'react'
import { Copy, Mail } from 'lucide-react'
import { Heading, ErrorState, useToast } from '@/components/Glass'
const faqs = [
  [
    'How do I reserve a seat?',
    'Log in as a student, open a program in Explore Programs and choose Register now. Your dashboard shows confirmed registrations.',
  ],
  [
    'What happens when a program fills up?',
    'Choose Join waitlist. A cancellation promotes the first student in line. Check your dashboard for changes. Check Notifications for promotions.',
  ],
  [
    'Can I cancel after the deadline?',
    'Yes. Open the program and cancel before its start time. If you join again, you go to the back of any waitlist.',
  ],
  [
    'Who can publish a program?',
    'Faculty and organisers can submit drafts for their department. An admin reviews each submission before it appears in Explore Programs.',
  ],
  [
    'Where can I find certificates and attendance?',
    'Open Attendance for your event pass. After check-in and event completion, the organiser can issue your certificate under Certificates.',
  ],
  [
    'Who can answer questions about an event?',
    'Use the contact details on the program page, or ask the department running it.',
  ],
]
export function HelpContact() {
  const toast = useToast()
  const [error, set] = useState('')
  async function copy(e) {
    e.preventDefault()
    const { name, email, message } = Object.fromEntries(new FormData(e.currentTarget))
    if (!name.trim() || !message.trim()) return set('Enter your name and message.')
    try {
      await navigator.clipboard.writeText(name + ' <' + email + '>\n\n' + message)
      set('')
      toast('Draft copied. Paste it into your email app.')
    } catch {
      set('Clipboard access is unavailable. Select your draft and copy it manually.')
    }
  }
  return (
    <div className="wrap page">
      <Heading title="Help & contact" detail="Get help with registration, waitlists and program reviews." />
      <div className="split">
        <section className="panel">
          <h2 className="mb-4">Common questions</h2>
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <form className="glass panel stack" onSubmit={copy}>
          <span className="tile-icon">
            <Mail />
          </span>
          <h2>Draft a message</h2>
          <p>
            Direct submission is unavailable. Copy your draft into your email app to send it to the organiser.
            Nothing is sent or stored here.
          </p>
          <label>
            Name
            <input name="name" className="input" required maxLength={100} />
          </label>
          <label>
            Email
            <input type="email" name="email" className="input" required maxLength={254} />
          </label>
          <label>
            Message
            <textarea rows={4} className="input" name="message" required maxLength={3000} />
          </label>
          {error && <ErrorState error={error} />}
          <button className="btn primary">
            <Copy />
            Copy draft
          </button>
        </form>
      </div>
    </div>
  )
}
