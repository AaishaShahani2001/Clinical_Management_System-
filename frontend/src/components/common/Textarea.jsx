import '@fontsource-variable/inter'
import { useId, useState } from 'react'

const resizeClasses = {
  none: 'resize-none',
  vertical: 'resize-y',
  both: 'resize',
}

/**
 * Reusable multiline textarea field.
 * onChange receives the string value.
 * Supports controlled value or uncontrolled defaultValue, validation states, and optional character count.
 */
export default function Textarea({
  id,
  label,
  value,
  defaultValue,
  onChange,
  placeholder,
  rows = 4,
  maxLength,
  showCount = false,
  resize = 'vertical',
  required = false,
  disabled = false,
  readOnly = false,
  error,
  success = false,
  helperText,
  className = '',
  'aria-describedby': externalDescription,
  'aria-invalid': externalInvalid,
  ...textareaProps
}) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const messageId = `${textareaId}-message`
  const [internalLength, setInternalLength] = useState(() => (defaultValue ? String(defaultValue).length : 0))

  const isControlled = value !== undefined
  const currentLength = isControlled ? String(value).length : internalLength
  const invalid = Boolean(error) || externalInvalid === true || externalInvalid === 'true'
  const valid = success && !invalid
  const message = (typeof error === 'string' && error) || helperText
  const description = [externalDescription, message ? messageId : null].filter(Boolean).join(' ') || undefined
  const valueProps = isControlled ? { value } : { defaultValue }

  const border = invalid
    ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
    : valid
      ? 'border-[#16A34A] focus:border-[#2563EB] focus:ring-[#2563EB]/20'
      : 'border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#2563EB] focus:ring-[#2563EB]/20'

  function handleChange(event) {
    const nextValue = event.target.value
    if (!isControlled) {
      setInternalLength(nextValue.length)
    }
    onChange?.(nextValue)
  }

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}>
      {label && (
        <label htmlFor={textareaId} className="text-[13px] leading-5 font-medium text-[#334155]">
          {label}
          {required && <span aria-hidden="true" className="ml-1 text-[#DC2626]">*</span>}
        </label>
      )}
      <textarea
        {...textareaProps}
        {...valueProps}
        id={textareaId}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={handleChange}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={invalid ? true : externalInvalid}
        aria-describedby={description}
        className={`w-full min-w-0 rounded-[6px] border px-3 py-2.5 text-[14px] leading-5 font-normal text-[#334155] transition-colors outline-none placeholder:text-[#64748B] focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:hover:border-[#CBD5E1] ${resizeClasses[resize] ?? resizeClasses.vertical} ${border} ${disabled ? 'bg-[#F1F5F9]' : 'bg-[#FFFFFF]'}`}
      />
      {(message || showCount) && (
        <div className="flex items-start justify-between gap-3">
          {message ? (
            <p id={messageId} aria-live="polite" className={`text-[13px] leading-5 ${invalid ? 'text-[#DC2626]' : valid ? 'text-[#15803D]' : 'text-[#64748B]'}`}>
              {message}
            </p>
          ) : (
            <span />
          )}
          {showCount && (
            <span className="shrink-0 text-[12px] leading-5 text-[#64748B]">
              {maxLength ? `${currentLength}/${maxLength}` : currentLength}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
