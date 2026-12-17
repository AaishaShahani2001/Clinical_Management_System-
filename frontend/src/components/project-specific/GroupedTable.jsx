import { Fragment } from 'react'
import TableHeader from '../common/TableHeader.jsx'
import TableRow from '../common/TableRow.jsx'
import './GroupedTable.css'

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
    <div className="grouped-table">
      <table>
        <TableHeader columns={columns} sortBy={sortBy} sortDirection={sortDirection} onSort={onSort} />
        <tbody>
          {groups.map((group) => (
            <Fragment key={group.key}>
              {group.heading && (
                <tr className="group-row">
                  <td colSpan={columns.length}>
                    <div>{group.heading}</div>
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
