/**
 * Prints one part of the page (an invoice, a receipt, a summary or a report) without the menus around it.
 * A copy of the element is placed beside the app, and the app itself is hidden on paper.
 */
export function printArea(element) {
  if (!element) return
  const app = document.getElementById('root')
  const sheet = document.createElement('div')
  sheet.className = 'hidden print:block [print-color-adjust:exact]'
  sheet.appendChild(element.cloneNode(true))
  document.body.appendChild(sheet)
  app.classList.add('print:hidden')
  window.print()
  app.classList.remove('print:hidden')
  sheet.remove()
}
