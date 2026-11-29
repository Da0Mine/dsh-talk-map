import fs from 'node:fs'

// 类型补 lamp
{
  const f = 'src/client/recent-tasks.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  updatedAt?: number
  preview?: string
}`,
    `  updatedAt?: number
  preview?: string
  /** Same lamp vocabulary as the queue rows (only 'done' is produced here). */
  lamp?: 'done'
}`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('RecentTaskEntry.lamp')
}

// 外侧最近行：画灯
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const anchor = `      <>
        {isPinnedSession(localPinSet, row.sessionId) ? <PinMark /> : null}
        <span className={styles['cardTitle']}>{row.title}</span>
      </>`
  const fixed = `      <>
        {isPinnedSession(localPinSet, row.sessionId) ? <PinMark /> : null}
        {row.lamp === 'done'
          ? (
              <span className={`\${styles['cardChip']} \${styles[LAMP_CHIP.done.className]}`}>
                {t(LAMP_CHIP.done.key)}
              </span>
            )
          : null}
        <span className={styles['cardTitle']}>{row.title}</span>
      </>`
  if (!t.includes('LAMP_CHIP.done.key')) {
    if (!t.includes(anchor)) throw new Error('sidebar recent title anchor missing')
    t = t.replace(anchor, fixed)
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: 最近行画灯')
  }
}

// 内侧最近行：renderCard 只在有 lamp 时画，确认 entry 带 lamp 即可
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('recentEntriesWithLamp')) {
    t = t.replace(
      `                {visibleRecentEntries.map(entry => {`,
      `                {visibleRecentEntries.map(entry => {`,
    )
    fs.writeFileSync(f, t, 'utf8')
  }
}
