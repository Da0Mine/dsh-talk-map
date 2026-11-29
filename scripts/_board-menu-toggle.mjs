import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `      // Mark it unread by hand: exactly the "finished, nobody looked" state the
      // map computes on its own, cleared the same way (open the conversation).
      items.push({
        key: 'unread',
        icon: 'unread',
        label: t('menu.markUnread'),
        onPick: () => {
          close()
          if (card !== undefined) sessionActivity.markFinished(card.sessionId)
        },
      })`,
  `      // One item, two directions: a card already waiting for review offers the opposite action.
      const unreadNow = card !== undefined && glowOf(card.sessionId) === 'done'
      items.push({
        key: 'unread',
        icon: 'unread',
        label: unreadNow ? t('menu.markRead') : t('menu.markUnread'),
        onPick: () => {
          close()
          if (card === undefined) return
          if (unreadNow) sessionActivity.acknowledge(card.sessionId)
          else sessionActivity.markFinished(card.sessionId)
        },
      })`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('棋盘菜单：双向切换')
