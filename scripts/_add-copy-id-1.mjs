import fs from 'node:fs'

// ── 1) 剪贴板工具（带 execCommand 兜底） ───────────────────────────────────────
fs.writeFileSync('src/client/clipboard.ts', `/**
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
`, 'utf8')

// ── 2) 图标 ────────────────────────────────────────────────────────────────────
{
  const f = 'src/client/MenuIcons.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("| 'copy'")) {
    t = t.replace(`  | 'digest'\n`, `  | 'digest'\n  | 'copy'\n`)
  }
  if (!t.includes('  copy: (')) {
    t = t.replace(
      `const PATHS: Record<MenuIconName, React.JSX.Element> = {\n`,
      `const PATHS: Record<MenuIconName, React.JSX.Element> = {
  copy: (
    <>
      <path fill="currentColor" d="M6 5.5h9.2c.7 0 1.3.6 1.3 1.3v9.2c0 .7-.6 1.3-1.3 1.3H6c-.7 0-1.3-.6-1.3-1.3V6.8c0-.7.6-1.3 1.3-1.3z" opacity="0.35" />
      <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" d="M5.2 11V4.4c0-.7.6-1.3 1.3-1.3H13" />
      <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" d="M8.2 8.2h8.6c.7 0 1.3.6 1.3 1.3v8.6c0 .7-.6 1.3-1.3 1.3H8.2c-.7 0-1.3-.6-1.3-1.3V9.5c0-.7.6-1.3 1.3-1.3z" />
    </>
  ),
`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('MenuIcons: copy 图标已加')
}

// ── 3) 文案 ────────────────────────────────────────────────────────────────────
{
  const f = 'src/client/i18n.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("'menu.copySessionId'")) {
    t = t.replace(
      `  'menu.unpin': '取消置顶',\n`,
      `  'menu.unpin': '取消置顶',\n  'menu.copySessionId': '复制会话 ID',\n  'copy.sessionIdDone': '已复制会话 ID',\n`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('i18n: 文案已加')
}
