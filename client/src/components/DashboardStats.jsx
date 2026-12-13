import { BriefcaseBusiness, CheckCircle2, CircleX, Send, Video } from 'lucide-react'

const cards = [
  {
    key: 'total',
    label: 'Total applications',
    icon: BriefcaseBusiness,
    tone: 'violet',
  },
  { key: 'applied', label: 'Applied', icon: Send, tone: 'blue' },
  { key: 'interviews', label: 'Interview', icon: Video, tone: 'blue' },
  { key: 'selected', label: 'Selected', icon: CheckCircle2, tone: 'green' },
  { key: 'rejected', label: 'Rejected', icon: CircleX, tone: 'rose' },
]

export default function DashboardStats({ stats }) {
  return (
    <section className="stats-grid" aria-label="Application overview">
      {cards.map(({ key, label, icon: Icon, tone }) => (
        <article className="stat-card" key={key}>
          <div className={`stat-icon ${tone}`}>
            <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
          </div>
          <div className="stat-copy">
            <span>{label}</span>
            <strong>{stats[key] ?? 0}</strong>
          </div>
          <span className="stat-period">All time</span>
        </article>
      ))}
    </section>
  )
}
