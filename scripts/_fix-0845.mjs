import fs from 'node:fs'

// 1) 撤掉我在最近任务行上加的重复图标（保持原样，不加新图标）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const chipBlock = [
    "        {row.lamp === 'done'",
    '          ? (',
    "              <span className={styles['cardChip'] + ' ' + styles[LAMP_CHIP.done.className]}>",
    '                {t(LAMP_CHIP.done.key)}',
    '              </span>',
    '            )',
    '          : null}',
    '',
  ].join('\n')
  if (t.includes(chipBlock)) {
    t = t.replace(chipBlock, '')
    fs.writeFileSync(f, t, 'utf8')
    console.log('已移除最近行新增图标')
  } else {
    console.log('未找到新增图标块（可能已被移除）')
  }
}

// 2) 手动标记直接进队列：绕开 lampOf 与"已打开"过滤，保证可见
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('manual unread rows')) {
    const anchor = '    // Priority first, then the user\'s drag position inside that priority'
    const injected = [
      '    // Rows the user marked by hand appear no matter what lampOf or the "already opened" rule',
      '    // says: that pair is why marking a card you were looking at did nothing at all.',
      '    for (const sessionId of manualUnread) {',
      '      if (out.some(row => row.sessionId === sessionId)) continue',
      '      const summary = sessions.byId[sessionId]',
      '      if (summary === undefined) continue',
      '      if (summary.origin === \'subagent\') continue',
      '      if (archivedSessionIds.has(sessionId)) continue',
      '      out.push({',
      '        cardId: cardBySession.get(sessionId) ?? sessionId,',
      '        sessionId,',
      '        lamp: \'done\',',
      '        title: summary.displayTitle ?? sessionId,',
      '        ...(summary.updatedAt !== undefined ? { updatedAt: summary.updatedAt } : {}),',
      '      })',
      '    }',
      '',
      anchor,
    ].join('\n')
    if (!t.includes(anchor)) throw new Error('rows sort anchor missing')
    t = t.replace(anchor, injected)
    fs.writeFileSync(f, t, 'utf8')
    console.log('手动标记直接进队列')
  }
}
