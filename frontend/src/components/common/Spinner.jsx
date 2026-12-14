import '@fontsource-variable/inter'
import { LoaderCircle } from 'lucide-react'

const sizeStyles = {
  sm: { icon: 'size-4', label: 'text-[12px] leading-5' },
  md: { icon: 'size-6', label: 'text-[14px] leading-5' },
  lg: { icon: 'size-8', label: 'text-[16px] leading-6' },
}

const variantStyles = {
  primary: 'text-[#2563EB]',
  dark: 'text-[#334155]',
  light: 'text-[#FFFFFF]',
}

/**
 * Reusable loading spinner.
 * Supports small, medium, and large sizes, semantic color variants, and optional label text.
 */
export default function Spinner({
  size = 'md',
  variant = 'primary',
  label = '',
  className = '',
  ...props
}) {
  const activeSize = sizeStyles[size] ?? sizeStyles.md
  const activeVariant = variantStyles[variant] ?? variantStyles.primary

  return (
    <div
      {...props}
      role="status"
      aria-live="polite"
      className={`inline-flex items-center justify-center gap-2 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
    >
      <LoaderCircle
        aria-hidden="true"
        strokeWidth={1.8}
        className={`${activeSize.icon} ${activeVariant} shrink-0 animate-spin motion-reduce:animate-none`}
      />
      {label ? (
        <span className={`${activeSize.label} font-medium text-[#334155]`}>
          {label}
        </span>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </div>
  )
}