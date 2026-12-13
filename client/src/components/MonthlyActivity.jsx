function monthLabel(value) {
  const [year, month] = value.split('-').map(Number)
  return new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  )
}

export default function MonthlyActivity({ months }) {
  const maximum = Math.max(1, ...months.map(({ count }) => count))
  const chartDescription = months
    .map(({ month, count }) => `${monthLabel(month)}: ${count}`)
    .join(', ')

  return (
    <section className="insight-card monthly-card" aria-labelledby="monthly-title">
      <div className="insight-heading">
        <div>
          <span className="eyebrow">KEEP YOUR MOMENTUM</span>
          <h2 id="monthly-title">Application activity</h2>
        </div>
        <span className="insight-caption">Last 12 months</span>
      </div>
      <div className="monthly-chart" role="img" aria-label={`Monthly application counts for the last twelve months: ${chartDescription}`}>
        {months.map(({ month, count }) => (
          <div className="month-column" key={month} title={`${month}: ${count} applications`}>
            <span className="month-value">{count}</span>
            <div className="month-track">
              <span
                className="month-bar"
                style={{ height: count ? `${Math.max(4, (count / maximum) * 100)}%` : '0%' }}
              />
            </div>
            <span className="month-label">{monthLabel(month)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
