import { Fragment } from 'react'
import TableHeader from '../common/TableHeader.jsx'
import TableRow from '../common/TableRow.jsx'

/**
 * The common table with a heading row above each group (a month or a day).
 * groups: [{ key, heading?, rows }], a group without a heading shows only its rows.
 */
export default function GroupedTable({
  columns,
  groups,
  rowKey,
  sortBy,
  sortDirection,
  onSort,
  onRowClick,
  rowClassName,
}) {
  return (
    <div className="border border-divider w-full overflow-x-auto rounded-[10px] bg-white">
      <table className="[&_td]:px-[11px] [&_td]:tabular-nums [&_th]:px-[11px] w-full">
        <TableHeader columns={columns} sortBy={sortBy} sortDirection={sortDirection} onSort={onSort} />
        <tbody>
          {groups.map((group) => (
            <Fragment key={group.key}>
              {group.heading && (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="[&_strong]:font-semibold [&_strong]:text-body-text px-[11px] border-b border-divider tabular-nums h-[38px] bg-app-background text-[12px] text-muted"
                  >
                    <div className="flex justify-between gap-3">{group.heading}</div>
                  </td>
                </tr>
              )}
              {group.rows.map((row, index) => (
                <TableRow
                  key={rowKey(row)}
                  row={row}
                  rowIndex={index}
                  columns={columns}
                  onClick={onRowClick}
                  className={rowClassName?.(row)}
                />
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}
