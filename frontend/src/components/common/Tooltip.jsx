import '@fontsource-variable/inter'
import { useEffect, useId, useState } from 'react'

const placementMap = {
  top: {
    box: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    arrow:
      'top-full left-1/2 -translate-x-1/2 border-t-[#334155] border-x-transparent border-b-transparent',
  },
  bottom: {
    box: 'top-full left-1/2 -translate-x-1/2 mt-2',
    arrow:
      'bottom-full left-1/2 -translate-x-1/2 border-b-[#334155] border-x-transparent border-t-transparent',
  },
  left: {
    box: 'right-full top-1/2 -translate-y-1/2 mr-2',
    arrow:
      'left-full top-1/2 -translate-y-1/2 border-l-[#334155] border-y-transparent border-r-transparent',
  },
  right: {
    box: 'left-full top-1/2 -translate-y-1/2 ml-2',
    arrow:
      'right-full top-1/2 -translate-y-1/2 border-r-[#334155] border-y-transparent border-l-transparent',
  },
}

/**
 * Reusable contextual tooltip shown on hover or keyboard focus.
 * Supports top, bottom, left, and right placements and closes on Escape.
 */
export default function Tooltip({
  content,
  placement = 'top',
  disabled = false,
  children,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const tooltipId = useId()
  const config = placementMap[placement] ?? placementMap.top

  useEffect(() => {
    if (!open) return
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  if (!content || disabled) {
    return children
  }

  return (
    <div
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      className={`relative inline-flex items-center [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
    >
      <span aria-describedby={open ? tooltipId : undefined}>{children}</span>

      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute z-50 w-max max-w-xs rounded-[6px] bg-[#334155] px-3 py-1.5 text-[13px] leading-5 font-medium text-[#FFFFFF] shadow-sm ${config.box}`}
        >
          {content}
          <span
            aria-hidden="true"
            className={`absolute size-0 border-[5px] ${config.arrow}`}
          />
        </div>
      )}
    </div>
  )
}