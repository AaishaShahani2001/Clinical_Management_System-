import { Link } from 'react-router-dom'
import './ClinicPage.css'

/**
 * Page frame for the doctor, appointment, dashboard and front desk screens.
 * scope: class that the page's own stylesheet is written under.
 * crumbs: [{ label, to? }], last item is the current page.
 */
export default function ClinicPage({ scope, crumbs, eyebrow, title, subtitle, actions, children }) {
  return (
    <div className={`clinic ${scope}`}>
      {crumbs && (
        <nav className="breadcrumb" aria-label="Breadcrumb">
          {crumbs.map((crumb, index) => (
            <span key={crumb.label} className={index === crumbs.length - 1 ? 'current' : ''}>
              {index > 0 && <span className="crumb-sep">/</span>}
              {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}
            </span>
          ))}
        </nav>
      )}
      <header className="page-header">
        <div>
          {eyebrow && <p className="welcome-tag">{eyebrow}</p>}
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-sub">{subtitle}</p>}
        </div>
        {actions && <div className="header-actions">{actions}</div>}
      </header>
      {children}
    </div>
  )
}
