/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
/** No DOM access until explicitly enabled. Mount the returned node in a positioned host. */
export function createCredit({ showCredit = false } = {}) {
  if (showCredit !== true) return null
  const link = document.createElement('a')
  link.href = 'https://akshittiwari.cv'
  link.target = '_blank'
  link.rel = 'noopener'
  link.textContent = 'Built with Toran'
  link.style.cssText = 'position:absolute;right:8px;bottom:8px;z-index:2;padding:5px 8px;border-radius:6px;background:Canvas;color:CanvasText;font:12px/1.4 system-ui;text-decoration:underline;text-underline-offset:2px;pointer-events:auto'
  return link
}
