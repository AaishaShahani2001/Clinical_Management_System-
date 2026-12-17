export default function Card({ title, children, className = '', action }) {
  return (
    <section className={`rounded-xl border border-divider bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between">
          {title && <h2 className="text-section-heading font-medium text-slate-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
