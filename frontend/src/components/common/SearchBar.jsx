import '@fontsource-variable/inter'
import { useRef } from 'react'
import { Search, X } from 'lucide-react'

/** Controlled search field: the parent owns the value and performs filtering. */
export default function SearchBar({
  value = '',
  onChange,
  onClear,
  placeholder = 'Search...',
  label = 'Search',
  disabled = false,
  className = '',
  ...inputProps
}) {
  const inputRef = useRef(null)

  function clearSearch() {
    onChange?.('')
    onClear?.()
    inputRef.current?.focus()
  }

  return (
    <div className={`flex h-[42px] w-full min-w-0 items-center gap-2 rounded-[6px] border border-[#CBD5E1] px-3 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] transition-colors focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20 ${disabled ? 'cursor-not-allowed bg-[#F1F5F9]' : 'bg-[#FFFFFF]'} ${className}`}>
      <Search aria-hidden="true" className="size-4 shrink-0 text-[#334155]" strokeWidth={1.8} />
      <input
        {...inputProps}
        ref={inputRef}
        type="search"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        disabled={disabled}
        className="h-full min-w-0 flex-1 appearance-none bg-transparent text-[14px] font-normal text-[#334155] outline-none placeholder:text-[#64748B] disabled:cursor-not-allowed disabled:text-[#64748B] [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value !== '' && (
        <button
          type="button"
          aria-label={`Clear ${label.toLowerCase()}`}
          title="Clear search"
          disabled={disabled}
          onClick={clearSearch}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[#64748B] enabled:hover:bg-[#F1F5F9] enabled:hover:text-[#334155] focus-visible:outline-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  )
}
