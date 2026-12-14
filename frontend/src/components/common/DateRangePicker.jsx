import '@fontsource-variable/inter'
import { useId, useState } from 'react'
import { Calendar, ArrowRight } from 'lucide-react'

/**
 * Reusable date range picker (start date to end date).
 * onChange receives { startDate, endDate } with ISO date strings (YYYY-MM-DD).
 * Supports controlled startDate/endDate or uncontrolled defaultStartDate/defaultEndDate.
 */
export default function DateRangePicker({
  id,
  label,
  startDate,
  endDate,
  defaultStartDate = '',
  defaultEndDate = '',
  onChange,
  startLabel = 'Start date',
  endLabel = 'End date',
  min,
  max,
  required = false,
  disabled = false,
  readOnly = false,
  error,
  success = false,
  helperText,
  className = '',
  'aria-describedby': externalDescription,
  'aria-invalid': externalInvalid,
}) {
  const generatedId = useId()
  const baseId = id ?? generatedId
  const startId = `${baseId}-start`
  const endId = `${baseId}-end`
  const messageId = `${baseId}-message`

  const [internalStart, setInternalStart] = useState(defaultStartDate)
  const [internalEnd, setInternalEnd] = useState(defaultEndDate)

  const isStartControlled = startDate !== undefined
  const isEndControlled = endDate !== undefined
  const currentStart = isStartControlled ? startDate : internalStart
  const currentEnd = isEndControlled ? endDate : internalEnd

  const rangeOrderInvalid = Boolean(currentStart && currentEnd && currentStart > currentEnd)
  const effectiveError = error || (rangeOrderInvalid ? 'End date must be on or after start date.' : undefined)
  const invalid = Boolean(effectiveError) || externalInvalid === true || externalInvalid === 'true'
  const valid = success && !invalid
  const message = (typeof effectiveError === 'string' && effectiveError) || helperText
  const description = [externalDescription, message ? messageId : null].filter(Boolean).join(' ') || undefined

  const border = invalid
    ? 'border-[#DC2626] focus-within:border-[#DC2626] focus-within:ring-[#DC2626]/20'
    : valid
      ? 'border-[#16A34A] focus-within:border-[#2563EB] focus-within:ring-[#2563EB]/20'
      : 'border-[#CBD5E1] hover:border-[#94A3B8] focus-within:border-[#2563EB] focus-within:ring-[#2563EB]/20'

  function handleStartChange(nextStart) {
    if (!isStartControlled) setInternalStart(nextStart)
    onChange?.({ startDate: nextStart, endDate: currentEnd })
  }

  function handleEndChange(nextEnd) {
    if (!isEndControlled) setInternalEnd(nextEnd)
    onChange?.({ startDate: currentStart, endDate: nextEnd })
  }

  return (
    <fieldset className={`flex min-w-0 flex-col gap-1.5 border-0 p-0 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}>
      {label && (
        <legend className="mb-1.5 text-[13px] leading-5 font-medium text-[#334155]">
          {label}
          {required && <span aria-hidden="true" className="ml-1 text-[#DC2626]">*</span>}
        </legend>
      )}
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <div
          className={`flex h-[42px] w-full items-center gap-2 rounded-[6px] border px-3 transition-colors focus-within:ring-2 ${border} ${disabled ? 'cursor-not-allowed bg-[#F1F5F9] hover:border-[#CBD5E1]' : 'bg-[#FFFFFF]'}`}
        >
          <Calendar aria-hidden="true" className={`size-4 shrink-0 ${disabled ? 'text-[#94A3B8]' : 'text-[#64748B]'}`} strokeWidth={1.8} />
          <input
            id={startId}
            type="date"
            value={currentStart}
            min={min}
            max={currentEnd || max}
            onChange={(event) => handleStartChange(event.target.value)}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            aria-label={startLabel}
            aria-invalid={invalid ? true : externalInvalid}
            aria-describedby={description}
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] font-normal text-[#334155] outline-none disabled:cursor-not-allowed disabled:text-[#64748B]"
          />
        </div>
        <span aria-hidden="true" className="hidden items-center justify-center text-[#64748B] sm:inline-flex">
          <ArrowRight className="size-4" strokeWidth={1.8} />
        </span>
        <div
          className={`flex h-[42px] w-full items-center gap-2 rounded-[6px] border px-3 transition-colors focus-within:ring-2 ${border} ${disabled ? 'cursor-not-allowed bg-[#F1F5F9] hover:border-[#CBD5E1]' : 'bg-[#FFFFFF]'}`}
        >
          <Calendar aria-hidden="true" className={`size-4 shrink-0 ${disabled ? 'text-[#94A3B8]' : 'text-[#64748B]'}`} strokeWidth={1.8} />
          <input
            id={endId}
            type="date"
            value={currentEnd}
            min={currentStart || min}
            max={max}
            onChange={(event) => handleEndChange(event.target.value)}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            aria-label={endLabel}
            aria-invalid={invalid ? true : externalInvalid}
            aria-describedby={description}
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] font-normal text-[#334155] outline-none disabled:cursor-not-allowed disabled:text-[#64748B]"
          />
        </div>
      </div>
      {message && (
        <p id={messageId} aria-live="polite" className={`text-[13px] leading-5 ${invalid ? 'text-[#DC2626]' : valid ? 'text-[#15803D]' : 'text-[#64748B]'}`}>
          {message}
        </p>
      )}
    </fieldset>
  )
}
