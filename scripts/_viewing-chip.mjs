import fs from 'node:fs'

// i18n
{
  const f = 'src/client/i18n.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("'statusRail.viewing'")) {
    t = t.replace(/(\s*)'statusRail\.more': '查看更多',/, `$1'statusRail.more': '查看更多',$1'statusRail.viewing': '查看中',`)
    t = t.replace(/(\s*)'statusRail\.more': 'Show more',/, `$1'statusRail.more': 'Show more',$1'statusRail.viewing': 'Viewing',`)
    fs.writeFileSync(f, t, 'utf8')
    console.log('i18n: 查看中')
  }
}

// 内侧：队列卡与最近卡都显示"查看中"标记
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('statusRailViewing')) {
    t = t.replace(
      `      <div className={styles['cardTop']}>
        <span className={styles['cardTitle']}>{entry.title}</span>`,
      `      <div className={styles['cardTop']}>
        {props.currentSessionId !== undefined && entry.sessionId === props.currentSessionId
          ? <span className={styles['statusRailViewing']}>{t('statusRail.viewing')}</span>
          : null}
        <span className={styles['cardTitle']}>{entry.title}</span>`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('内侧：查看中标记')
  }
}

// 外侧
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('statusRailViewing')) {
    t = t.replace(
      `              <div className={styles['cardTop']}>
                <span className={styles['cardTitle']}>{row.title}</span>`,
      `              <div className={styles['cardTop']}>
                {activeSession !== undefined && row.sessionId === activeSession
                  ? <span className={styles['statusRailViewing']}>{t('statusRail.viewing')}</span>
                  : null}
                <span className={styles['cardTitle']}>{row.title}</span>`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('外侧：查看中标记（队列行）')
  }
}

// CSS
{
  const f = 'src/client/talk-map.module.css'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('.statusRailViewing')) {
    t += `
/* 「查看中」: makes the temporary promotion visible instead of inferable. */
.statusRailViewing {
  flex: none;
  margin-right: 6px;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 9.5px;
  line-height: 1.5;
  color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #4ade80) 82%, white);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #4ade80) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary, #4ade80) 40%, transparent);
}
`
    fs.writeFileSync(f, t, 'utf8')
    console.log('CSS: 查看中')
  }
}
