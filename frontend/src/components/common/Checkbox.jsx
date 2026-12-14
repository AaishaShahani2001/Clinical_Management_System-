import '@fontsource-variable/inter'
import { useEffect, useId, useRef } from 'react'
import { Check, Minus } from 'lucide-react'

/**
 * Reusable checkbox control.
 * onChange receives the new boolean checked state.
 * Supports controlled checked or uncontrolled defaultChecked, plus indeterminate state.
 */
export default function Checkbox({
  id,
  label,
  description,
  checked,
  defaultChecked,
  indeterminate = false,
  onChange,
  required = false,
  disabled = false,
  error,
  className = '',
  'aria-describedby': externalDescription,
  'aria-invalid': externalInvalid,
  ...inputProps
}) {
  const generatedId = useId()
  const checkboxId = id ?? generatedId
  const descriptionId = `${checkboxId}-description`
  const errorId = `${checkboxId}-error`
  const inputRef = useRef(null)

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate
    }
  }, [indeterminate])

  const invalid = Boolean(error) || externalInvalid === true || externalInvalid === 'true'
  const errorMessage = typeof error === 'string' && error ? error : null
  const describedBy = [
    externalDescription,
    description ? descriptionId : null,
    errorMessage ? errorId : null,
  ].filter(Boolean).join(' ') || undefined

  const checkedProps = checked === undefined ? { defaultChecked } : { checked }

  return (
    <div className={`flex flex-col gap-1 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${className}`}>
      <label
        htmlFor={checkboxId}
        className={`inline-flex items-start gap-2.5 select-none ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
      >
        <span className="relative mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center">
          <input
            {...inputProps}
            {...checkedProps}
            ref={inputRef}
            id={checkboxId}
            type="checkbox"
            onChange={(event) => onChange?.(event.target.checked)}
            required={required}
            disabled={disabled}
            aria-invalid={invalid ? true : externalInvalid}
            aria-describedby={describedBy}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`flex size-[18px] items-center justify-center rounded-[4px] border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#2563EB] ${
              invalid
                ? 'border-[#DC2626] bg-[#FFFFFF] peer-checked:border-[#DC2626] peer-checked:bg-[#DC2626]'
                : indeterminate
                  ? 'border-[#2563EB] bg-[#2563EB]'
                  : 'border-[#CBD5E1] bg-[#FFFFFF] peer-enabled:hover:border-[#2563EB] peer-checked:border-[#2563EB] peer-checked:bg-[#2563EB] peer-checked:peer-enabled:hover:border-[#1D4ED8] peer-checked:peer-enabled:hover:bg-[#1D4ED8]'
            } ${indeterminate ? '[&_svg]:opacity-100' : '[&_svg]:opacity-0 peer-checked:[&_svg]:opacity-100'} ${disabled ? 'bg-[#F1F5F9]' : ''}`}
          >
            {indeterminate ? (
              <Minus className="size-3.5 text-[#FFFFFF] transition-opacity" strokeWidth={2.5} />
            ) : (
              <Check className="size-3.5 text-[#FFFFFF] transition-opacity" strokeWidth={2.5} />
            )}
          </span>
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
      {errorMessage && (
        <p id={errorId} aria-live="polite" className="pl-[28px] text-[13px] leading-5 text-[#DC2626]">
          {errorMessage}
        </p>
      )}
    </div>
  )
}
