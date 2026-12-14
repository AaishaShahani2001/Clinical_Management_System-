import '@fontsource-variable/inter'
import { useId } from 'react'
import { Clock } from 'lucide-react'

/**
 * Reusable time picker.
 * onChange receives the time string (HH:MM or HH:MM:SS) or empty string.
 * Supports controlled value or uncontrolled defaultValue.
 */
export default function TimePicker({
  id,
  label,
  value,
  defaultValue,
  onChange,
  min,
  max,
  step,
  required = false,
  disabled = false,
  readOnly = false,
  error,
  success = false,
  helperText,
  className = '',
  'aria-describedby': externalDescription,
  'aria-invalid': externalInvalid,
  ...inputProps
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-message`
  const invalid = Boolean(error) || externalInvalid === true || externalInvalid === 'true'
  const valid = success && !invalid
  const message = (typeof error === 'string' && error) || helperText
  const description = [externalDescription, message ? messageId : null].filter(Boolean).join(' ') || undefined
  const valueProps = value === undefined ? { defaultValue } : { value }

  const border = invalid
    ? 'border-[#DC2626] focus-within:border-[#DC2626] focus-within:ring-[#DC2626]/20'
    : valid
      ? 'border-[#16A34A] focus-within:border-[#2563EB] focus-within:ring-[#2563EB]/20'
      : 'border-[#CBD5E1] hover:border-[#94A3B8] focus-within:border-[#2563EB] focus-within:ring-[#2563EB]/20'

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-[13px] leading-5 font-medium text-[#334155]">
          {label}
          {required && <span aria-hidden="true" className="ml-1 text-[#DC2626]">*</span>}
        </label>
      )}
      <div
        className={`flex h-[42px] w-full items-center gap-2 rounded-[6px] border px-3 transition-colors focus-within:ring-2 ${border} ${disabled ? 'cursor-not-allowed bg-[#F1F5F9] hover:border-[#CBD5E1]' : 'bg-[#FFFFFF]'}`}
      >
        <Clock aria-hidden="true" className={`size-4 shrink-0 ${disabled ? 'text-[#94A3B8]' : 'text-[#64748B]'}`} strokeWidth={1.8} />
        <input
          {...inputProps}
          {...valueProps}
          id={inputId}
          type="time"
          min={min}
          max={max}
          step={step}
          onChange={(event) => onChange?.(event.target.value)}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={invalid ? true : externalInvalid}
          aria-describedby={description}
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] font-normal text-[#334155] outline-none disabled:cursor-not-allowed disabled:text-[#64748B]"
        />
      </div>
      {message && (
        <p id={messageId} aria-live="polite" className={`text-[13px] leading-5 ${invalid ? 'text-[#DC2626]' : valid ? 'text-[#15803D]' : 'text-[#64748B]'}`}>
          {message}
        </p>
      )}
    </div>
  )
}
