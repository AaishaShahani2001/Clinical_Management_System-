import { Link } from 'react-router-dom'

const variants = {
  primary: 'bg-primary text-white border-transparent hover:bg-primary-dark',
  secondary: 'bg-white text-body-text border-input-border hover:bg-table-header',
}

/** Link with the same look as the common Button, for actions that open another page. */
export default function LinkButton({ to, variant = 'primary', icon, size = 'md', className = '', children }) {
  return (
    <Link
      to={to}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-[6px] border font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        size === 'sm' ? 'h-8 px-3 text-label' : 'h-10 px-4 text-body'
      } ${variants[variant]} ${className}`}
    >
      {icon && (
        <span aria-hidden="true" className="inline-flex shrink-0 [&_svg]:size-4">
          {icon}
        </span>
      )}
      {children}
    </Link>
  )
}
