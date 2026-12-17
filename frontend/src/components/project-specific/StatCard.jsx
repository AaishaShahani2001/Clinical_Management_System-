export default function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-divider bg-white p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary-light text-primary"><Icon size={16} /></span>
        <span className="text-body text-muted">{label}</span>
      </div>
      <p className="mt-3 text-[26px] leading-8 font-semibold text-slate-900">{value}</p>
      {sub && <p className="text-label text-muted">{sub}</p>}
    </div>
  )
}
