import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react'
import ActivityTimeline from './ActivityTimeline.jsx'

const statuses = ['Applied', 'Interview', 'Selected', 'Rejected']

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value))
}

function initials(company) {
  return company
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

export default function ApplicationList({
  applications,
  loading,
  onEdit,
  onDelete,
  onStatusChange,
  onAddNote,
  updatingId,
}) {
  if (loading) {
    return (
      <div className="application-list loading-list" aria-label="Loading applications" aria-busy="true">
        {[1, 2, 3].map((item) => <div className="application-skeleton" key={item} />)}
      </div>
    )
  }

  if (!applications.length) return null

  return (
    <div className="application-list">
      {applications.map((application) => (
        <article className="application-card" key={application._id}>
          <div className={`company-avatar avatar-${application.companyName.length % 5}`}>
            {initials(application.companyName)}
          </div>
          <div className="application-main">
            <div className="company-line">
              <h3>{application.companyName}</h3>
              <span className={`status-badge status-${application.status.toLowerCase()}`}>
                <span className="status-dot" />
                {application.status}
              </span>
            </div>
            <p className="application-role">{application.role}</p>
            <div className="application-meta">
              <span><MapPin size={14} />{application.location}</span>
              <span><CalendarDays size={14} />Applied {formatDate(application.applicationDate)}</span>
              {application.source && <span className="source-tag">{application.source}</span>}
              {application.jobUrl && (
                <a className="job-link" href={application.jobUrl} target="_blank" rel="noreferrer">
                  Job posting <ArrowUpRight size={12} />
                </a>
              )}
            </div>
            {application.interviewDate && (
              <p className="scheduled-detail"><strong>Interview:</strong> {formatDate(application.interviewDate)}{application.interviewDetails ? ` · ${application.interviewDetails}` : ''}</p>
            )}
            {application.followUpDate && (
              <p className="scheduled-detail"><strong>Follow up:</strong> {formatDate(application.followUpDate)}</p>
            )}
            {application.notes && <p className="application-notes">{application.notes}</p>}
          </div>
          <div className="card-actions">
            <label className="status-control">
              <span className="sr-only">Change status for {application.companyName}</span>
              <select
                value={application.status}
                disabled={updatingId === application._id}
                onChange={(event) => onStatusChange(application, event.target.value)}
              >
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
            <button
              className="icon-button"
              type="button"
              onClick={() => onEdit(application)}
              aria-label={`Edit ${application.companyName} application`}
              title="Edit application"
            >
              <Pencil size={16} />
            </button>
            <button
              className="icon-button danger-hover"
              type="button"
              onClick={() => onDelete(application)}
              aria-label={`Delete ${application.companyName} application`}
              title="Delete application"
            >
              <Trash2 size={16} />
            </button>
          </div>
          <ActivityTimeline application={application} onAddNote={onAddNote} />
          <ArrowUpRight className="card-corner-icon" size={16} aria-hidden="true" />
        </article>
      ))}
    </div>
  )
}
