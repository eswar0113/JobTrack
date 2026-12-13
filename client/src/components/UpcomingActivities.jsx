import { CalendarClock, CalendarDays, Video } from 'lucide-react'

function formatActivityDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

export default function UpcomingActivities({ activities }) {
  return (
    <section className="insight-card upcoming-card" aria-labelledby="upcoming-title">
      <div className="insight-heading">
        <div>
          <span className="eyebrow">STAY ONE STEP AHEAD</span>
          <h2 id="upcoming-title">Coming up</h2>
        </div>
        <CalendarClock className="insight-heading-icon" size={18} />
      </div>
      {!activities.length ? (
        <div className="upcoming-empty">
          <CalendarDays size={18} />
          <span>No interviews or follow-ups scheduled in the next 30 days.</span>
        </div>
      ) : (
        <ul className="upcoming-list">
          {activities.slice(0, 5).map((activity) => (
            <li className="upcoming-item" key={`${activity.applicationId}-${activity.type}`}>
              <span className={`upcoming-icon ${activity.type}`}>
                {activity.type === 'interview' ? <Video size={15} /> : <CalendarDays size={15} />}
              </span>
              <span className="upcoming-copy">
                <strong>{activity.type === 'interview' ? 'Interview' : 'Follow up'} · {activity.companyName}</strong>
                <small>{activity.role} · {formatActivityDate(activity.date)}</small>
                {activity.details && <small className="upcoming-details">{activity.details}</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
