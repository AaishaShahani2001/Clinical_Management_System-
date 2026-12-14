import '@fontsource-variable/inter'
import { useId, useState } from 'react'

/**
 * Reusable toggle / switch control.
 * onChange receives the new boolean checked state.
 * Supports controlled checked or uncontrolled defaultChecked.
 */
export default function Toggle({
  id,
  label,
  description,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  className = '',
  'aria-label': ariaLabel,
  'aria-describedby': externalDescription,
  ...buttonProps
}) {
  const generatedId = useId()
  const toggleId = id ?? generatedId
  const labelId = `${toggleId}-label`
  const descriptionId = `${toggleId}-description`
  const [internalChecked, setInternalChecked] = useState(defaultChecked)

  const isControlled = checked !== undefined
  const isChecked = isControlled ? checked : internalChecked
  const describedBy = [externalDescription, description ? descriptionId : null].filter(Boolean).join(' ') || undefined

  function handleToggle() {
    if (disabled) return
    const nextValue = !isChecked
    if (!isControlled) {
      setInternalChecked(nextValue)
    }
    onChange?.(nextValue)
  }

  return (
    <div className={`inline-flex items-start gap-3 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] ${disabled ? 'opacity-60' : ''} ${className}`}>
      <button
        {...buttonProps}
        id={toggleId}
        type="button"
        role="switch"
        aria-checked={isChecked}
        aria-label={!label ? ariaLabel : undefined}
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={handleToggle}
        className={`relative mt-0.5 inline-flex h-[22px] w-[40px] shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed ${
          isChecked
            ? 'bg-[#2563EB] enabled:hover:bg-[#1D4ED8]'
            : 'bg-[#CBD5E1] enabled:hover:bg-[#94A3B8]'
        } ${disabled ? '' : 'cursor-pointer'}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block size-[18px] rounded-full bg-[#FFFFFF] shadow-xs transition-transform ${
            isChecked ? 'translate-x-[18px]' : 'translate-x-0'
          }`}
        />
      </button>
      {(label || description) && (
        <span className="flex min-w-0 flex-col">
          {label && (
            <label
              id={labelId}
              htmlFor={toggleId}
              className={`text-[14px] leading-5 font-medium text-[#334155] select-none ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {label}
            </label>
          )}
          {description && (
            <span id={descriptionId} className="text-[13px] leading-5 text-[#64748B]">
              {description}
            </span>
          )}
        </span>
      )}
    </div>
  )
}
