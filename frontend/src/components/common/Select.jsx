import '@fontsource-variable/inter'
import { useId } from 'react'
import { ChevronDown } from 'lucide-react'

/**
 * Reusable dropdown / select field.
 * options: array of strings or { value, label, disabled? } objects.
 * onChange receives the selected value string.
 * Supports controlled value or uncontrolled defaultValue.
 */
export default function Select({
  id,
  label,
  options = [],
  value,
  defaultValue,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  error,
  success = false,
  helperText,
  className = '',
  'aria-describedby': externalDescription,
  'aria-invalid': externalInvalid,
  ...selectProps
}) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const messageId = `${selectId}-message`
  const invalid = Boolean(error) || externalInvalid === true || externalInvalid === 'true'
  const valid = success && !invalid
  const message = (typeof error === 'string' && error) || helperText
  const description = [externalDescription, message ? messageId : null].filter(Boolean).join(' ') || undefined
  const valueProps = value === undefined
    ? { defaultValue: defaultValue ?? (placeholder ? '' : undefined) }
    : { value }
  const isPlaceholderSelected = placeholder && value === ''

  const border = invalid
    ? 'border-[#DC2626] focus-within:border-[#DC2626] focus-within:ring-[#DC2626]/20'
    : valid
      ? 'border-[#16A34A] focus-within:border-[#2563EB] focus-within:ring-[#2563EB]/20'
      : 'border-[#CBD5E1] hover:border-[#94A3B8] focus-within:border-[#2563EB] focus-within:ring-[#2563EB]/20'

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}>
      {label && (
        <label htmlFor={selectId} className="text-[13px] leading-5 font-medium text-[#334155]">
          {label}
          {required && <span aria-hidden="true" className="ml-1 text-[#DC2626]">*</span>}
        </label>
      )}
      <div
        className={`relative flex h-[42px] w-full items-center rounded-[6px] border transition-colors focus-within:ring-2 ${border} ${disabled ? 'cursor-not-allowed bg-[#F1F5F9] hover:border-[#CBD5E1]' : 'bg-[#FFFFFF]'}`}
      >
        <select
          {...selectProps}
          {...valueProps}
          id={selectId}
          onChange={(event) => onChange?.(event.target.value)}
          required={required}
          disabled={disabled}
          aria-invalid={invalid ? true : externalInvalid}
          aria-describedby={description}
          className={`h-full w-full min-w-0 cursor-pointer appearance-none bg-transparent py-2 pr-9 pl-3 text-[14px] font-normal outline-none disabled:cursor-not-allowed disabled:text-[#64748B] ${isPlaceholderSelected ? 'text-[#64748B]' : 'text-[#334155]'}`}
        >
          {placeholder && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options.map((option) => {
            const optionValue = typeof option === 'string' ? option : option.value
            const optionLabel = typeof option === 'string' ? option : option.label
            const optionDisabled = typeof option === 'object' ? Boolean(option.disabled) : false
            return (
              <option key={optionValue} value={optionValue} disabled={optionDisabled}>
                {optionLabel}
              </option>
            )
          })}
        </select>
        <ChevronDown
          aria-hidden="true"
          className={`pointer-events-none absolute right-3 size-4 shrink-0 ${disabled ? 'text-[#94A3B8]' : 'text-[#64748B]'}`}
          strokeWidth={1.8}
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
