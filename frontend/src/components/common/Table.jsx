import '@fontsource-variable/inter'
import TableHeader from './TableHeader'
import TableRow from './TableRow'
import Spinner from './Spinner'
import EmptyState from './EmptyState'

/**
 * Reusable data table composing TableHeader, TableRow, Spinner, and EmptyState.
 */
export default function Table({
  columns = [],
  data = [],
  rowKey = 'id',
  selectedRowKey = null,
  sortBy = null,
  sortDirection = 'asc',
  onSort,
  onRowClick,
  loading = false,
  emptyVariant = 'no-data',
  emptyTitle,
  emptyDescription,
  emptyAction,
  className = '',
  ...props
}) {
  function getKey(row, idx) {
    if (typeof rowKey === 'function') return rowKey(row, idx)
    return row?.[rowKey] ?? idx
  }

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-[#FFFFFF] p-10 ${className}`}
      >
        <Spinner size="md" label="Loading records..." />
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        variant={emptyVariant}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className={className}
      />
    )
  }

  return (
    <div
      className={`w-full overflow-x-auto rounded-[10px] border border-[#E2E8F0] bg-[#FFFFFF] ${className}`}
    >
      <table {...props} className="w-full border-collapse">
        <TableHeader
          columns={columns}
          sortBy={sortBy}
          sortDirection={sortDirection}
          onSort={onSort}
        />
        <tbody>
          {data.map((row, idx) => {
            const key = getKey(row, idx)
            return (
              <TableRow
                key={key}
                row={row}
                columns={columns}
                rowIndex={idx}
                selected={selectedRowKey !== null && key === selectedRowKey}
                onClick={onRowClick}
              />
            )
          })}
        </tbody>
      </table>
    </div>
  )
}