import { useEffect } from 'react'

/** Calls onEscape when Escape is pressed, while active is true. */
export default function useEscapeKey(active, onEscape) {
  useEffect(() => {
    if (!active) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onEscape()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, onEscape])
}
