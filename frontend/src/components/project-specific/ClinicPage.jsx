import { Link } from 'react-router-dom'

/**
 * Page frame for the doctor, appointment, dashboard and front desk screens.
 * crumbs: [{ label, to? }], last item is the current page.
 */
export default function ClinicPage({ ref, crumbs, eyebrow, title, subtitle, actions, children }) {
  return (
    <div ref={ref} className="relative text-body-text [section+&]:mt-5">
      {crumbs && (
        <nav className="flex flex-wrap mb-2 text-[13px] text-muted" aria-label="Breadcrumb">
          {crumbs.map((crumb, index) => (
            <span key={crumb.label} className={index === crumbs.length - 1 ? 'text-body-text font-medium' : ''}>
              {index > 0 && <span className="mx-1.5 text-muted">/</span>}
              {crumb.to ? (
                <Link to={crumb.to} className="hover:text-primary">
                  {crumb.label}
                </Link>
              ) : (
                crumb.label
              )}
            </span>
          ))}
        </nav>
      )}
      <header className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          {eyebrow && <p className="mb-1 text-[13px] font-semibold text-primary">{eyebrow}</p>}
          <h1 className="text-[24px] font-semibold leading-8">{title}</h1>
          {subtitle && <p className="mt-1 text-muted leading-[1.6]">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </header>
      {children}
    </div>
  )
}
