import fs from 'node:fs'

// ---------- StatusRail：滚动到最近任务时栏头改成「最近的任务」 ----------
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')

  if (!t.includes('atRecent')) {
    t = t.replace(
      `  const [recentLimit, setRecentLimit] = useState(RECENT_PAGE_SIZE)`,
      `  const [recentLimit, setRecentLimit] = useState(RECENT_PAGE_SIZE)
  /** Scrolled into 「最近的任务」: the sticky header should name that section, not the queue. */
  const [atRecent, setAtRecent] = useState(false)
  const recentHeadRef = useRef<HTMLDivElement | null>(null)`,
    )
    // scroll 监听
    t = t.replace(
      `    panel.addEventListener('wheel', onWheel, { passive: false })`,
      `    const onScroll = (): void => {
      const head = recentHeadRef.current
      if (head === null) { setAtRecent(false); return }
      const panelRect = panel.getBoundingClientRect()
      setAtRecent(head.getBoundingClientRect().top <= panelRect.top + 8)
    }
    onScroll()
    panel.addEventListener('scroll', onScroll, { passive: true })
    panel.addEventListener('wheel', onWheel, { passive: false })`,
    )
    t = t.replace(
      `    return () => { panel.removeEventListener('wheel', onWheel) }`,
      `    return () => {
      panel.removeEventListener('wheel', onWheel)
      panel.removeEventListener('scroll', onScroll)
    }`,
    )
    // 头部文案随滚动切换
    t = t.replace(
      `          <span className={styles['statusRailTitle']}>{t('statusRail.title')}</span>
          <span className={styles['statusRailCount']}>{props.entries.length}</span>`,
      `          <span className={styles['statusRailTitle']}>{atRecent ? t('statusRail.recent') : t('statusRail.title')}</span>
          <span className={styles['statusRailCount']}>{atRecent ? unpinnedRecentEntries.length : props.entries.length}</span>`,
    )
    // 最近区标题挂 ref
    t = t.replace(
      `                <div className={styles['statusRailRecentHead']}>{t('statusRail.recent')}</div>`,
      `                <div ref={recentHeadRef} className={styles['statusRailRecentHead']}>{t('statusRail.recent')}</div>`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('StatusRail: 栏头随滚动切换')
  }
}

// ---------- SidebarQueue：同样 ----------
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('atRecent')) {
    t = t.replace(
      `  const [recentLimit, setRecentLimit] = useState(RECENT_PAGE_SIZE)`,
      `  const [recentLimit, setRecentLimit] = useState(RECENT_PAGE_SIZE)
  /** Scrolled into 「最近的任务」: the sticky header names that section instead of the queue. */
  const [atRecent, setAtRecent] = useState(false)
  const recentHeadRef = useRef<HTMLDivElement | null>(null)`,
    )
    t = t.replace(
      `    list.addEventListener('wheel', onWheel, { passive: false })`,
      `    const onScroll = (): void => {
      const head = recentHeadRef.current
      if (head === null) { setAtRecent(false); return }
      setAtRecent(head.getBoundingClientRect().top <= list.getBoundingClientRect().top + 8)
    }
    onScroll()
    list.addEventListener('scroll', onScroll, { passive: true })
    list.addEventListener('wheel', onWheel, { passive: false })`,
    )
    t = t.replace(
      `      list.removeEventListener('wheel', onWheel)`,
      `      list.removeEventListener('wheel', onWheel)
      list.removeEventListener('scroll', onScroll)`,
    )
    t = t.replace(
      `        <span className={styles['sidebarQueueHeadText']}>{t('statusRail.title')}</span>
        <span className={styles['sidebarQueueCount']}>{rows.length}</span>`,
      `        <span className={styles['sidebarQueueHeadText']}>{atRecent ? t('statusRail.recent') : t('statusRail.title')}</span>
        <span className={styles['sidebarQueueCount']}>{atRecent ? unpinnedRecentRows.length : rows.length}</span>`,
    )
    t = t.replace(
      `              <div className={styles['sidebarQueueRecentHead']}>{t('statusRail.recent')}</div>`,
      `              <div ref={recentHeadRef} className={styles['sidebarQueueRecentHead']}>{t('statusRail.recent')}</div>`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: 栏头随滚动切换')
  }
}
