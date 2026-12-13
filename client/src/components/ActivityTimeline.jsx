import { useState } from 'react'
import { ChevronDown, MessageSquarePlus } from 'lucide-react'

const eventLabels = {
  created: 'Application added',
  status_changed: 'Status changed',
  interview_updated: 'Interview details updated',
  follow_up_updated: 'Follow-up date updated',
  note_added: 'Note added',
}

function formatActivityTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export default function ActivityTimeline({ application, onAddNote }) {
  const [expanded, setExpanded] = useState(false)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submitNote(event) {
    event.preventDefault()
    if (!note.trim()) return
    setSaving(true)
    setError('')
    try {
      if (await onAddNote(application, note.trim())) setNote('')
      else setError('The note could not be saved. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="activity-section">
      <button
        className="activity-toggle"
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span><MessageSquarePlus size={14} /> Activity · {application.activity?.length || 0}</span>
        <ChevronDown size={15} className={expanded ? 'chevron-open' : ''} />
      </button>
      {expanded && (
        <div className="activity-content">
          {application.activity?.length ? (
            <ol className="activity-timeline">
              {[...application.activity].reverse().map((event) => (
                <li key={event._id}>
                  <span className="activity-marker" />
                  <div>
                    <strong>
                      {eventLabels[event.type] || 'Activity'}
                      {event.fromStatus && event.toStatus
                        ? ` · ${event.fromStatus} → ${event.toStatus}`
                        : ''}
                    </strong>
                    <time dateTime={event.at}>{formatActivityTime(event.at)}</time>
                    {event.note && <p>{event.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="activity-empty">No activity recorded yet.</p>
          )}
          <form className="activity-note-form" onSubmit={submitNote}>
            <input
              aria-label={`Add activity note for ${application.companyName}`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add a note to the timeline..."
              maxLength={1000}
              required
            />
            <button type="submit" className="button button-quiet" disabled={saving || !note.trim()}>
              {saving ? 'Saving…' : 'Add note'}
            </button>
          </form>
          {error && <p className="activity-note-error" role="alert">{error}</p>}
        </div>
      )}
    </div>
  )
}
