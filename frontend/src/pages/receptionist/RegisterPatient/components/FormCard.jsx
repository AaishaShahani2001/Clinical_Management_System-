export default function FormCard({
  icon,
  title,
  subtitle,
  action,
  children,
  className = '',
  tone = 'default',
  iconClass = 'bg-primary-light text-primary',
}) {
  const border = {
    default: 'border-divider',
    danger: 'border-[#FECACA]',
    warning: 'border-[#FDE68A]',
  }[tone] ?? 'border-divider'

  return (
    <section className={`rounded-[12px] border bg-white ${border} ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-divider px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-start gap-3">
          {icon && (
            <span className={`grid size-9 shrink-0 place-items-center rounded-[8px] [&_svg]:size-4 ${iconClass}`}>
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-section-heading font-semibold text-body-text">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12px] leading-5 text-muted">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}
