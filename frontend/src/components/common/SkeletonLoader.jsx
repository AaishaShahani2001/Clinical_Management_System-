import '@fontsource-variable/inter'

/**
 * Reusable skeleton placeholder loader for text, avatars, blocks, cards, and table rows.
 */
export default function SkeletonLoader({
  variant = 'text', // 'text' | 'circle' | 'rect' | 'card' | 'table-row'
  lines = 3,
  columns = 4,
  width,
  height,
  className = '',
  ...props
}) {
  const customStyle = {
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
  }

  if (variant === 'circle') {
    return (
      <div
        {...props}
        aria-hidden="true"
        style={customStyle}
        className={`size-10 shrink-0 rounded-full bg-[#E2E8F0] animate-pulse motion-reduce:animate-none [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
      />
    )
  }

  if (variant === 'rect') {
    return (
      <div
        {...props}
        aria-hidden="true"
        style={customStyle}
        className={`h-24 w-full rounded-[6px] bg-[#E2E8F0] animate-pulse motion-reduce:animate-none [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
      />
    )
  }

  if (variant === 'card') {
    return (
      <div
        {...props}
        aria-hidden="true"
        style={customStyle}
        className={`space-y-3 rounded-[10px] border border-[#E2E8F0] bg-[#FFFFFF] p-5 animate-pulse motion-reduce:animate-none [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-4 w-1/3 rounded-[6px] bg-[#E2E8F0]" />
          <div className="size-8 rounded-full bg-[#F1F5F9]" />
        </div>
        <div className="h-7 w-1/2 rounded-[6px] bg-[#E2E8F0]" />
        <div className="h-3.5 w-2/3 rounded-[6px] bg-[#F1F5F9]" />
      </div>
    )
  }

  if (variant === 'table-row') {
    return (
      <div
        {...props}
        aria-hidden="true"
        className={`flex h-[52px] min-h-[52px] w-full items-center gap-4 border-b border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 animate-pulse motion-reduce:animate-none [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
      >
        {Array.from({ length: columns }).map((_, idx) => (
          <div
            key={idx}
            className="h-4 flex-1 rounded-[6px] bg-[#E2E8F0]"
          />
        ))}
      </div>
    )
  }

  return (
    <div
      {...props}
      aria-hidden="true"
      className={`w-full space-y-2.5 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
    >
      {Array.from({ length: lines }).map((_, idx) => {
        const isLast = lines > 1 && idx === lines - 1
        return (
          <div
            key={idx}
            style={idx === 0 && width !== undefined ? { width } : undefined}
            className={`h-3.5 rounded-[6px] bg-[#E2E8F0] animate-pulse motion-reduce:animate-none ${
              isLast ? 'w-3/4' : 'w-full'
            }`}
          />
        )
      })}
    </div>
  )
}