import { useEffect } from 'react'

const MESSAGE = 'You have unsaved changes. Leave this page without saving?'

/** Asks before a link click, refresh or tab close drops unsaved changes. */
export default function useUnsavedChanges(dirty) {
  useEffect(() => {
    if (!dirty) return undefined

    function onBeforeUnload(event) {
      event.preventDefault()
    }

    function onClickCapture(event) {
      const link = event.target.closest('a[href]')
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return
      if ((link.getAttribute('href') || '').startsWith('#')) return
      if (link.pathname === window.location.pathname && link.search === window.location.search) return
      if (!window.confirm(MESSAGE)) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onClickCapture, true)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onClickCapture, true)
    }
  }, [dirty])
}
