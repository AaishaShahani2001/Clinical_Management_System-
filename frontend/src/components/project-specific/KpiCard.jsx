import Icon from './Icon.jsx'

/** Summary card: icon, label, value and a short note. */
export default function KpiCard({ cls, icon, label, value, note, isText = false }) {
  return (
    <article className="card kpi">
      <div className={`kpi-icon ${cls}`}>
        <Icon name={icon} size={22} />
      </div>
      <div className="min-w-0">
        <div className="kpi-label">{label}</div>
        <div className={`kpi-value ${isText ? 'text' : ''}`} title={String(value)}>
          {value}
        </div>
        <div className="kpi-note">{note}</div>
      </div>
    </article>
  )
}
