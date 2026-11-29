import fs from 'node:fs'

// 1) 回退文案：一律「标为未读」
{
  const f = 'src/client/i18n.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace("'menu.markUnread': '标为待查看',", "'menu.markUnread': '标为未读',")
  t = t.replace("'menu.markedUnread': '已标为待查看',", "'menu.markedUnread': '已标为未读',")
  fs.writeFileSync(f, t, 'utf8')
  console.log('i18n: 标为未读')
}

// 2) 菜单：名称固定「标为未读」，点击按当前灯取反（已待查看则标为已读）
{
  const f = 'src/client/rail-menu.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    "      label: unreadNow ? t('menu.markRead') : t('menu.markUnread'),",
    "      label: t('menu.markUnread'),",
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('rail-menu: 名称回退')
}
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    "        label: unreadNow ? t('menu.markRead') : t('menu.markUnread'),",
    "        label: t('menu.markUnread'),",
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('board menu: 名称回退')
}

// 3) 最近任务条目带上灯：否则标了也没有任何可见变化
{
  const f = 'src/client/recent-tasks.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('isDone?:')) {
    t = t.replace(
      `  isHidden?: (sessionId: string) => boolean`,
      `  isHidden?: (sessionId: string) => boolean
  /** The session currently waits for review: the strip shows the same lamp as the queue. */
  isDone?: (sessionId: string) => boolean`,
    )
    t = t.replace(
      `      ...(preview !== undefined && preview !== '' ? { preview } : {}),
    })
  }
  // Finished sessions without a card`,
      `      ...(preview !== undefined && preview !== '' ? { preview } : {}),
      ...(input.isDone?.(card.sessionId) === true ? { lamp: 'done' as const } : {}),
    })
  }
  // Finished sessions without a card`,
    )
    t = t.replace(
      `      ...(preview !== undefined && preview !== '' ? { preview } : {}),
    })
  }

  const seenAt`,
      `      ...(preview !== undefined && preview !== '' ? { preview } : {}),
      ...(input.isDone?.(sessionId) === true ? { lamp: 'done' as const } : {}),
    })
  }

  const seenAt`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('recent-tasks: isDone → lamp')
  }
}

// 4) 两侧传入 isDone
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `    manualOrder: [...sharedOrder.get()],`,
    `    manualOrder: [...sharedOrder.get()],
    isDone: sessionId => finishedById.has(sessionId),`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: isDone')
}
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `      manualOrder: [...queueOrder],`,
    `      manualOrder: [...queueOrder],
      isDone: sessionId => finished.has(sessionId),`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: isDone')
}
