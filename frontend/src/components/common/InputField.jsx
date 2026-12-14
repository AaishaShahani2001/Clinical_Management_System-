import '@fontsource-variable/inter'
import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

/**
 * onChange receives the input value (a string, including type="number").
 * Supports controlled value or uncontrolled defaultValue; validation is supplied by the caller.
 */
export default function InputField({
  id,
  label,
  type = 'text',
  value,
  defaultValue,
  onChange,
  icon,
  required = false,
  disabled = false,
  readOnly = false,
  error,
  success = false,
  helperText,
  showPasswordToggle = true,
  className = '',
  'aria-describedby': externalDescription,
  'aria-invalid': externalInvalid,
  ...inputProps
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-message`
  const [passwordVisible, setPasswordVisible] = useState(false)
  const password = type === 'password'
  const invalid = Boolean(error) || externalInvalid === true || externalInvalid === 'true'
  const valid = success && !invalid
  const message = (typeof error === 'string' && error) || helperText
  const description = [externalDescription, message ? messageId : null].filter(Boolean).join(' ') || undefined
  const valueProps = value === undefined ? { defaultValue } : { value }
  const border = invalid
    ? 'border-[#DC2626] focus-within:border-[#DC2626] focus-within:ring-[#DC2626]/20'
    : valid
      ? 'border-[#16A34A] focus-within:border-[#2563EB] focus-within:ring-[#2563EB]/20'
      : 'border-[#CBD5E1] focus-within:border-[#2563EB] focus-within:ring-[#2563EB]/20'

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-[13px] leading-5 font-medium text-[#334155]">
          {label}{required && <span aria-hidden="true" className="ml-1 text-[#DC2626]">*</span>}
        </label>
      )}
      <div className={`flex h-[42px] w-full items-center gap-2 rounded-[6px] border px-3 transition-colors focus-within:ring-2 ${border} ${disabled ? 'cursor-not-allowed bg-[#F1F5F9]' : 'bg-[#FFFFFF]'}`}>
        {icon && <span aria-hidden="true" className="inline-flex shrink-0 text-[#334155] [&_svg]:size-4">{icon}</span>}
        <input
          {...inputProps}
          {...valueProps}
          id={inputId}
          type={password && passwordVisible ? 'text' : type}
          onChange={(event) => onChange?.(event.target.value)}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={invalid ? true : externalInvalid}
          aria-describedby={description}
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] font-normal text-[#334155] outline-none placeholder:text-[#64748B] disabled:cursor-not-allowed disabled:text-[#64748B]"
        />
        {password && showPasswordToggle && (
          <button
            type="button"
            disabled={disabled}
            aria-label="Show password"
            aria-pressed={passwordVisible}
            title={passwordVisible ? 'Hide password' : 'Show password'}
            onClick={() => setPasswordVisible((visible) => !visible)}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[#64748B] hover:text-[#334155] focus-visible:outline-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed"
          >
            {passwordVisible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          </button>
        )}
      </div>
      {message && (
        <p id={messageId} aria-live="polite" className={`text-[13px] leading-5 ${invalid ? 'text-[#DC2626]' : valid ? 'text-[#15803D]' : 'text-[#64748B]'}`}>
          {message}
        </p>
      )}
    </div>
  )
}
