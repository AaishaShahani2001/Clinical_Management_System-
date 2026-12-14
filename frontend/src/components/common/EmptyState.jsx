import '@fontsource-variable/inter'
import { FolderOpen, SearchX } from 'lucide-react'

/**
 * Reusable empty state for no-data and no-search-results views.
 * Accepts custom icon, title, description, and action slot via props.
 */
export default function EmptyState({
  variant = 'no-data', // 'no-data' | 'no-results'
  icon,
  title,
  description,
  action,
  className = '',
  ...props
}) {
  const isSearch = variant === 'no-results'

  const resolvedTitle =
    title ||
    (isSearch ? 'No matching results found' : 'No data available')

  const resolvedDescription =
    description ||
    (isSearch
      ? 'Try adjusting your search query or clearing active filters.'
      : 'There are currently no records to display here.')

  const DefaultIcon = isSearch ? SearchX : FolderOpen

  return (
    <div
      {...props}
      className={`flex flex-col items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-[#FFFFFF] px-6 py-10 text-center [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}
    >
      <div className="mb-3 inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-[#DBEAFE] text-[#2563EB]">
        {icon ? (
          <span aria-hidden="true" className="inline-flex shrink-0 [&_svg]:size-6">
            {icon}
          </span>
        ) : (
          <DefaultIcon aria-hidden="true" strokeWidth={1.8} className="size-6" />
        )}
      </div>

      <h3 className="text-[16px] leading-6 font-medium text-[#334155]">
        {resolvedTitle}
      </h3>

      {resolvedDescription && (
        <p className="mt-1 max-w-md text-[14px] leading-5 font-normal text-[#64748B]">
          {resolvedDescription}
        </p>
      )}

      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}