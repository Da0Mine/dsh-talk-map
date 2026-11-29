import fs from 'node:fs'

// 用行号精确替换 unread 菜单项（192-203 行区域）
{
  const f = 'src/client/rail-menu.tsx'
  const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
  const at = lines.findIndex(line => line.includes("key: 'unread'"))
  if (at < 0) throw new Error('unread item missing')
  // 找到该项结尾（下一个以 `    { key:` 或 `    }` 结尾的行）
  let end = at
  for (let i = at; i < lines.length; i += 1) {
    if (i > at && /^\s{4}\},?\s*$/.test(lines[i])) { end = i; break }
    if (i > at && /^\s{4}\{ key: /.test(lines[i])) { end = i - 1; break }
  }
  const block = [
    "      key: 'unread',",
    "      icon: 'unread',",
    "      // One item, two directions: a card that already waits for review offers the opposite.",
    "      label: unreadNow ? t('menu.markRead') : t('menu.markUnread'),",
    '      onPick: () => {',
    '        const target = props.target.sessionId',
    '        if (unreadNow) {',
    '          sessionActivity.acknowledge(target)',
    "          flash(t('menu.markAllReadDone'))",
    '        } else {',
    '          sessionActivity.markFinished(target)',
    "          flash(sessionActivity.isFinished(target) ? t('menu.markedUnread') : t('menu.markFailed'))",
    '        }',
    '        props.onChanged?.()',
    '        props.onClose()',
    '      },',
  ]
  lines.splice(at, end - at + 1, ...block)
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('unread 菜单项已重写（行', at + 1, '-', end + 1, '）')
}

// i18n：补三个键
{
  const f = 'src/client/i18n.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  'menu.markUnread': '标为未读',`,
    `  'menu.markUnread': '标为待查看',\n  'menu.markRead': '标为已读',\n  'menu.markAllReadDone': '已标为已读',\n  'menu.markedUnread': '已标为待查看',\n  'menu.markFailed': '标记未生效',`,
  )
  t = t.replace(
    `  'menu.markUnread': 'Mark as unread',`,
    `  'menu.markUnread': 'Mark as unread',\n  'menu.markRead': 'Mark as read',\n  'menu.markAllReadDone': 'Marked as read',\n  'menu.markedUnread': 'Marked as unread',\n  'menu.markFailed': 'Mark did not apply',`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('i18n 已补')
}
