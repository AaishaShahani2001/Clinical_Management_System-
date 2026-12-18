import Icon from './Icon.jsx'

const iconTone = {
  blue: 'bg-[#EFF6FF] text-primary',
  green: 'bg-[#DCFCE7] text-success',
  amber: 'bg-[#FEF3C7] text-[#B45309]',
  slate: 'bg-table-header text-muted',
  violet: 'bg-[#EDE9FE] text-[#7C3AED]',
  red: 'bg-danger-light text-danger',
}

/** Summary card: icon, label, value and a short note. */
export default function KpiCard({ cls, icon, label, value, note, isText = false }) {
  return (
    <article className="flex items-center gap-4 p-5 border border-divider bg-white rounded-[10px] min-[1281px]:max-[1420px]:gap-3 min-[1281px]:max-[1420px]:p-4">
      <div className={`grid place-items-center size-11 rounded-[10px] shrink-0 ${iconTone[cls]}`}>
        <Icon name={icon} size={22} />
      </div>
      <div className="min-w-0">
        <div className="text-[13px] text-muted font-medium">{label}</div>
        <div
          className={`font-semibold leading-[1.3] tabular-nums ${isText ? 'truncate text-[16px]' : 'text-[24px] min-[1281px]:max-[1420px]:text-[20px]'}`}
          title={String(value)}
        >
          {value}
        </div>
        <div className="text-[12px] text-muted">{note}</div>
      </div>
    </article>
  )
}
