import '@fontsource-variable/inter'
import { useId } from 'react'

/**
 * Reusable radio button control.
 * onChange receives the radio button's value when selected.
 * Supports controlled checked or uncontrolled defaultChecked.
 */
export default function RadioButton({
  id,
  name,
  value,
  label,
  description,
  checked,
  defaultChecked,
  onChange,
  required = false,
  disabled = false,
  error = false,
  className = '',
  'aria-describedby': externalDescription,
  'aria-invalid': externalInvalid,
  ...inputProps
}) {
  const generatedId = useId()
  const radioId = id ?? generatedId
  const descriptionId = `${radioId}-description`
  const invalid = Boolean(error) || externalInvalid === true || externalInvalid === 'true'
  const describedBy = [externalDescription, description ? descriptionId : null].filter(Boolean).join(' ') || undefined
  const checkedProps = checked === undefined ? { defaultChecked } : { checked }

  return (
    <label
      htmlFor={radioId}
      className={`inline-flex items-start gap-2.5 select-none [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${className}`}
    >
      <span className="relative mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center">
        <input
          {...inputProps}
          {...checkedProps}
          id={radioId}
          name={name}
          value={value}
          type="radio"
          onChange={(event) => onChange?.(event.target.value)}
          required={required}
          disabled={disabled}
          aria-invalid={invalid ? true : externalInvalid}
          aria-describedby={describedBy}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`flex size-[18px] items-center justify-center rounded-full border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#2563EB] ${
            invalid
              ? 'border-[#DC2626] bg-[#FFFFFF] peer-checked:border-[#DC2626]'
              : 'border-[#CBD5E1] bg-[#FFFFFF] peer-enabled:hover:border-[#2563EB] peer-checked:border-[#2563EB] peer-checked:peer-enabled:hover:border-[#1D4ED8]'
          } ${disabled ? 'bg-[#F1F5F9]' : ''}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute size-[8px] scale-0 rounded-full transition-transform peer-checked:scale-100 ${
            invalid ? 'bg-[#DC2626]' : 'bg-[#2563EB]'
          }`}
        />
      </span>
      {(label || description) && (
        <span className="flex min-w-0 flex-col">
          {label && (
            <span className="text-[14px] leading-5 font-medium text-[#334155]">
              {label}
              {required && <span aria-hidden="true" className="ml-1 text-[#DC2626]">*</span>}
            </span>
          )}
          {description && (
            <span id={descriptionId} className="text-[13px] leading-5 text-[#64748B]">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  )
}
