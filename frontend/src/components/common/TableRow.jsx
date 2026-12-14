import '@fontsource-variable/inter'
import TableCell from './TableCell'

/**
 * Reusable table row enforcing the 52px row height standard, #E2E8F0 borders, and #DBEAFE selection tint.
 */
export default function TableRow({
  row,
  columns = [],
  rowIndex = 0,
  selected = false,
  onClick,
  className = '',
  ...props
}) {
  return (
    <tr
      {...props}
      onClick={onClick ? () => onClick(row, rowIndex) : undefined}
      className={`h-[52px] min-h-[52px] border-b border-[#E2E8F0] last:border-b-0 transition-colors ${
        selected ? 'bg-[#DBEAFE]/40' : 'bg-[#FFFFFF]'
      } ${
        onClick
          ? 'cursor-pointer hover:bg-[#F8FAFC]'
          : 'hover:bg-[#F8FAFC]/70'
      } ${className}`}
    >
      {columns.map((col) => (
        <TableCell
          key={col.key}
          align={col.align}
          className={col.cellClassName || ''}
        >
          {col.render ? col.render(row, rowIndex) : row[col.key]}
        </TableCell>
      ))}
    </tr>
  )
}