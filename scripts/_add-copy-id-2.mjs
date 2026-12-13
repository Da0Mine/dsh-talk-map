import fs from 'node:fs'

// ── rail-menu：复制会话 ID ─────────────────────────────────────────────────────
{
  const f = 'src/client/rail-menu.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("key: 'copyId'")) {
    t = t.replace(
      `    { key: 'digest', icon: 'digest', label: t('menu.viewDigest'), onPick: openDigest },`,
      `    { key: 'digest', icon: 'digest', label: t('menu.viewDigest'), onPick: openDigest },
    {
      key: 'copyId',
      icon: 'copy',
      label: t('menu.copySessionId'),
      onPick: () => {
        copyText(props.target.sessionId)
        flash(t('copy.sessionIdDone'))
      },
    },`,
    )
  }
  if (!t.includes("from './clipboard.ts'")) {
    t = t.replace(`import { t } from './i18n.ts'`, `import { copyText } from './clipboard.ts'\nimport { t } from './i18n.ts'`)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('rail-menu: 已加复制会话 ID')
}

// ── MapCanvas：复制会话 ID ────────────────────────────────────────────────────
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("key: 'copyId'")) {
    const anchor = `      items.push({
        key: 'rename',
        icon: 'rename',
        label: t('menu.rename'),`
    if (!t.includes(anchor)) throw new Error('card menu rename anchor not found')
    t = t.replace(
      anchor,
      `      items.push({
        key: 'copyId',
        icon: 'copy',
        label: t('menu.copySessionId'),
        onPick: () => {
          close()
          if (card === undefined) return
          copyText(card.sessionId)
          showToast(t('copy.sessionIdDone'))
        },
      })
${anchor}`,
    )
  }
  if (!t.includes("from './clipboard.ts'")) {
    t = t.replace(/^import /m, `import { copyText } from './clipboard.ts'\nimport `)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: 已加复制会话 ID')
}
