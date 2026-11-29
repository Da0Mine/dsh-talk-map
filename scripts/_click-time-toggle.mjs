import fs from 'node:fs'

// 棋盘菜单：点击时按当时的灯决定方向（避免渲染期状态过期）
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const old = [
    "      const unreadNow = card !== undefined && glowOf(card.sessionId) === 'done'",
    '      items.push({',
    "        key: 'unread',",
    "        icon: 'unread',",
    "        label: t('menu.markUnread'),",
    '        onPick: () => {',
    '          close()',
    '          if (card === undefined) return',
    '          if (unreadNow) sessionActivity.acknowledge(card.sessionId)',
    '          else sessionActivity.markFinished(card.sessionId)',
    '        },',
    '      })',
  ].join('\n')
  const fresh = [
    '      items.push({',
    "        key: 'unread',",
    "        icon: 'unread',",
    "        label: t('menu.markUnread'),",
    '        onPick: () => {',
    '          close()',
    '          if (card === undefined) return',
    '          // Decided at click time: a render-time snapshot of the lamp went stale between opens.',
    "          const alreadyDone = glowOf(card.sessionId) === 'done'",
    '          if (alreadyDone) sessionActivity.acknowledge(card.sessionId)',
    '          else sessionActivity.markFinished(card.sessionId)',
    '        },',
    '      })',
  ].join('\n')
  if (!t.includes(old)) throw new Error('board menu block missing')
  t = t.replace(old, fresh)
  fs.writeFileSync(f, t, 'utf8')
  console.log('棋盘菜单：点击时判定')
}

// 侧栏菜单：同样在点击时判定
{
  const f = 'src/client/rail-menu.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const old = [
    '      onPick: () => {',
    '        const target = props.target.sessionId',
    '        if (unreadNow) {',
    '          sessionActivity.acknowledge(target)',
    "          flash(t('menu.markAllReadDone'))",
    '        } else {',
    '          sessionActivity.markFinished(target)',
    "          flash(sessionActivity.isFinished(target) ? t('menu.markedUnread') : t('menu.markFailed'))",
    '        }',
  ].join('\n')
  const fresh = [
    '      onPick: () => {',
    '        const target = props.target.sessionId',
    '        // Click-time decision, mirroring the map menu.',
    "        const alreadyDone = props.target.unread === true || sessionActivity.isFinished(target)",
    '        if (alreadyDone) {',
    '          sessionActivity.acknowledge(target)',
    "          flash(t('menu.markAllReadDone'))",
    '        } else {',
    '          sessionActivity.markFinished(target)',
    "          flash(sessionActivity.isFinished(target) ? t('menu.markedUnread') : t('menu.markFailed'))",
    '        }',
  ].join('\n')
  if (!t.includes(old)) throw new Error('rail menu block missing')
  t = t.replace(old, fresh)
  fs.writeFileSync(f, t, 'utf8')
  console.log('侧栏菜单：点击时判定')
}
