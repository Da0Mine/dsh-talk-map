import fs from 'node:fs'

// 外侧最近行画灯（用字符串拼接，避免模板字面量转义问题）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const anchor = [
    '      <>',
    "        {isPinnedSession(localPinSet, row.sessionId) ? <PinMark /> : null}",
    "        <span className={styles['cardTitle']}>{row.title}</span>",
    '      </>',
  ].join('\n')
  const chip = [
    '      <>',
    "        {isPinnedSession(localPinSet, row.sessionId) ? <PinMark /> : null}",
    "        {row.lamp === 'done'",
    '          ? (',
    "              <span className={styles['cardChip'] + ' ' + styles[LAMP_CHIP.done.className]}>",
    '                {t(LAMP_CHIP.done.key)}',
    '              </span>',
    '            )',
    '          : null}',
    "        <span className={styles['cardTitle']}>{row.title}</span>",
    '      </>',
  ].join('\n')
  if (!t.includes('LAMP_CHIP.done.key')) {
    if (!t.includes(anchor)) throw new Error('sidebar recent title anchor missing')
    t = t.replace(anchor, chip)
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: 最近行画灯')
  }
}

// probe：标签回到「标为未读」
{
  const f = 'test/probe.mjs'
  let t = fs.readFileSync(f, 'utf8')
  t = t.split('标为待查看').join('标为未读')
  t = t.split('「标为已读」').join('「标为未读」')
  fs.writeFileSync(f, t, 'utf8')
  console.log('probe: 标签回退')
}
