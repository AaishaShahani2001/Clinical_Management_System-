import '@fontsource-variable/inter'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

/**
 * Reusable column sort button for table headers.
 * Toggles between ascending and descending sort directions via onSort.
 */
export default function TableSortControl({
  label,
  active = false,
  direction = 'asc', // 'asc' | 'desc'
  onSort,
  className = '',
  ...buttonProps
}) {
  function handleClick(event) {
    event.stopPropagation()
    if (!onSort) return
    const nextDirection = active && direction === 'asc' ? 'desc' : 'asc'
    onSort(nextDirection)
  }

  return (
    <button
      {...buttonProps}
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 rounded-[6px] [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] text-[13px] leading-5 font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer ${
        active
          ? 'text-[#2563EB]'
          : 'text-[#334155] hover:text-[#2563EB]'
      } ${className}`}
    >
      <span>{label}</span>
      {!active ? (
        <ArrowUpDown
          aria-hidden="true"
          strokeWidth={1.8}
          className="size-3.5 shrink-0 text-[#64748B]"
        />
      ) : direction === 'asc' ? (
        <ArrowUp
          aria-hidden="true"
          strokeWidth={1.8}
          className="size-3.5 shrink-0 text-[#2563EB]"
        />
      ) : (
        <ArrowDown
          aria-hidden="true"
          strokeWidth={1.8}
          className="size-3.5 shrink-0 text-[#2563EB]"
        />
      )}
    </button>
  )
}