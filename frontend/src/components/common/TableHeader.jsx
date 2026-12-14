import '@fontsource-variable/inter'
import TableSortControl from './TableSortControl'

/**
 * Reusable table header row with #F1F5F9 surface, #E2E8F0 border, and optional sort controls.
 */
export default function TableHeader({
  columns = [],
  sortBy = null,
  sortDirection = 'asc', // 'asc' | 'desc'
  onSort,
  className = '',
  ...props
}) {
  return (
    <thead
      {...props}
      className={`[font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
    >
      <tr className="border-b border-[#E2E8F0] bg-[#F1F5F9]">
        {columns.map((col) => {
          const isSorted = sortBy === col.key
          const ariaSort = col.sortable
            ? isSorted
              ? sortDirection === 'asc'
                ? 'ascending'
                : 'descending'
              : 'none'
            : undefined

          const alignClass =
            col.align === 'right'
              ? 'text-right'
              : col.align === 'center'
                ? 'text-center'
                : 'text-left'

          return (
            <th
              key={col.key}
              scope="col"
              aria-sort={ariaSort}
              className={`px-4 py-3 ${alignClass} text-[13px] leading-5 font-medium text-[#334155] whitespace-nowrap ${
                col.headerClassName || ''
              }`}
            >
              {col.sortable ? (
                <TableSortControl
                  label={col.label}
                  active={isSorted}
                  direction={isSorted ? sortDirection : 'asc'}
                  onSort={(nextDir) => onSort?.(col.key, nextDir)}
                />
              ) : (
                <span>{col.label}</span>
              )}
            </th>
          )
        })}
      </tr>
    </thead>
  )
}