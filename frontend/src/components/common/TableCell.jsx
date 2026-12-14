import '@fontsource-variable/inter'

/**
 * Reusable table cell with consistent typography, alignment, and #334155 neutral text.
 */
export default function TableCell({
  children,
  align = 'left', // 'left' | 'center' | 'right'
  className = '',
  ...props
}) {
  const alignClass =
    align === 'right'
      ? 'text-right'
      : align === 'center'
        ? 'text-center'
        : 'text-left'

  return (
    <td
      {...props}
      className={`px-4 py-3 ${alignClass} [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] text-[14px] leading-5 font-normal text-[#334155] whitespace-nowrap ${className}`}
    >
      {children}
    </td>
  )
}