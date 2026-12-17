/** Lightweight table that matches the design (grey header row, row dividers). */
export default function SimpleTable({ columns, rows, rowKey, onRowClick, selectedKey, empty = 'No records found.' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left text-body">
        <thead>
          <tr className="bg-table-header">
            {columns.map((c) => (
              <th key={c.key} className="px-3 py-3 text-body font-medium text-body-text first:rounded-l-md last:rounded-r-md">{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-muted">{empty}</td></tr>
          )}
          {rows.map((row) => {
            const key = rowKey(row)
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-b border-divider ${onRowClick ? 'cursor-pointer hover:bg-app-background' : ''} ${selectedKey === key ? 'bg-primary-light/40' : ''}`}
              >
                {columns.map((c) => (
                  <td key={c.key} className="px-3 py-3.5 align-middle text-body-text">{c.render ? c.render(row) : row[c.key]}</td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
