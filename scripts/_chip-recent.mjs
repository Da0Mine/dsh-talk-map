import fs from 'node:fs'

// 内侧最近卡的标题行也加标记（renderCard 已统一处理，这里只补最近卡复用 renderCard 的路径）
// 外侧最近行标题同样是内联结构，单独补
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('recentViewingChip')) {
    t = t.replace(
      `                  <div className={styles['cardTop']}>
                    <>
        {isPinnedSession(localPinSet, row.sessionId) ? <PinMark /> : null}
        <span className={styles['cardTitle']}>{row.title}</span>
      </>
                  </div>`,
      `                  <div className={styles['cardTop']}>
                    {/* recentViewingChip */}
                    {activeSession !== undefined && row.sessionId === activeSession
                      ? <span className={styles['statusRailViewing']}>{t('statusRail.viewing')}</span>
                      : null}
                    <>
        {isPinnedSession(localPinSet, row.sessionId) ? <PinMark /> : null}
        <span className={styles['cardTitle']}>{row.title}</span>
      </>
                  </div>`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('外侧：最近行也加标记')
  }
}
