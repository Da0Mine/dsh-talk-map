import fs from 'node:fs'

// 1) 队列卡片：标题可拖出（复用宿主原生 drag payload）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('SESSION_DRAG_TYPE')) {
    const anchor = `export function SidebarQueue(): React.JSX.Element | null {`
    if (!t.includes(anchor)) throw new Error('sidebar anchor missing')
    t = t.replace(
      anchor,
      `/**
 * The host's own session drag payload: the native sidebar rows set exactly this type on dragstart,
 * and the composer / tab strip accept drops by reading it. Reusing the type (and the SessionId
 * value) is what makes our cards draggable with the official behaviour instead of a copy of it.
 */
const SESSION_DRAG_TYPE = 'application/x-dsh-session'

/** Markup for the card title: drag it out to the composer or the tab strip. */
function dragOut(sessionId: string): {
  draggable: true
  'data-drag-out': string
  title: string
  onDragStart: (event: React.DragEvent<HTMLElement>) => void
} {
  return {
    draggable: true,
    'data-drag-out': '',
    title: t('card.dragOut'),
    onDragStart: (event) => {
      try {
        event.dataTransfer.setData(SESSION_DRAG_TYPE, sessionId)
        event.dataTransfer.setData('text/plain', sessionId)
        event.dataTransfer.effectAllowed = 'copy'
      } catch {
        // A browser that refuses setData just does nothing; the click path still works.
      }
    },
  }
}

${anchor}`,
    )
  }
  const span = `<span className={styles['cardTitle']}>{row.title}</span>`
  const count = (t.split(span).length - 1)
  t = t.split(span).join(`<span className={styles['cardTitle']} {...dragOut(row.sessionId)}>{row.title}</span>`)
  fs.writeFileSync(f, t, 'utf8')
  console.log('标题已可拖出，替换', count, '处')
}

// 2) 重排：从「可拖出」区域按下的不进入重排
{
  const f = 'src/client/reorder.ts'
  let t = fs.readFileSync(f, 'utf8')
  const before = `    if ((event.target as HTMLElement).closest('button') !== null) return`
  if (!t.includes('[data-drag-out]')) {
    if (!t.includes(before)) throw new Error('reorder guard anchor missing')
    t = t.replace(
      before,
      `    if ((event.target as HTMLElement).closest('button') !== null) return
    // A card title is a native drag source (drop on the composer / tab strip); let that happen
    // instead of starting a reorder.
    if ((event.target as HTMLElement).closest('[data-drag-out]') !== null) return`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('reorder 已避开拖出区域')
}

// 3) 文案
{
  const f = 'src/client/i18n.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("'card.dragOut'")) {
    t = t.replace(
      `  'menu.copySessionId': '复制会话 ID',`,
      `  'menu.copySessionId': '复制会话 ID',\n  'card.dragOut': '拖到输入框或标签栏可打开这个会话',`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('文案已加')
}
