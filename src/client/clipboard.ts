/**
 * Copy plain text, with a fallback for when the async clipboard API is unavailable or rejected
 * (older Chromium, no secure context, permission refused). Returns whether a copy was attempted
 * successfully by the synchronous path; the async path reports failures through the fallback.
 */
export function copyText(value: string): void {
  const fallback = (): boolean => {
    try {
      const area = document.createElement('textarea')
      area.value = value
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.top = '-1000px'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }

  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined
  if (clipboard !== undefined && typeof clipboard.writeText === 'function') {
    void clipboard.writeText(value).catch(() => { fallback() })
    return
  }
  fallback()
}
