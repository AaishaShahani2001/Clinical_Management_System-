export default function DetailList({ items }) {
  return (
    <dl className="space-y-3">
      {items.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[130px_1fr] gap-3 text-body">
          <dt className="text-muted">{label}</dt>
          <dd className="font-medium text-body-text">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
