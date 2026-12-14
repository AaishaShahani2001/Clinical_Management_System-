import '@fontsource-variable/inter'
import { LoaderCircle } from 'lucide-react'

const variants = {
  primary: 'border-transparent bg-[#2563EB] text-[#FFFFFF] enabled:hover:bg-[#1D4ED8]',
  secondary: 'border-[#CBD5E1] bg-[#FFFFFF] text-[#334155] enabled:hover:bg-[#F1F5F9]',
  danger: 'border-transparent bg-[#DC2626] text-[#FFFFFF] enabled:hover:bg-[#B91C1C]',
  success: 'border-transparent bg-[#16A34A] text-[#FFFFFF] enabled:hover:bg-[#15803D]',
}

/**
 * General-purpose button. The caller supplies content and business behavior.
 * icon: an optional React element, e.g. <Plus />.
 */
export default function Button({
  children,
  variant = 'primary',
  icon,
  type = 'button',
  onClick,
  disabled = false,
  loading = false,
  loadingText,
  className = '',
  ...buttonProps
}) {
  return (
    <button
      {...buttonProps}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex h-[40px] max-w-full shrink-0 items-center justify-center gap-2 rounded-[6px] border px-[16px] [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant] ?? variants.primary} ${className}`}
    >
      {loading ? (
        <LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
      ) : icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 [&_svg]:size-4">{icon}</span>
      ) : null}
      {loading ? (loadingText ?? children) : children}
    </button>
  )
}
