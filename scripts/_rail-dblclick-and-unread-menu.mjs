import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// ---- 1) rail menu: label follows the card's current unread state (reactive) ----
{
  const f = 'src/client/rail-menu.tsx'
  let t = read(f)
  const imp = `import { useEffect, useRef, useState } from 'react'`
  if (!t.includes(imp)) throw new Error('react import anchor missing')
  t = t.replace(imp, `import { useEffect, useRef, useState, useSyncExternalStore } from 'react'`)
  const anchor = `  const unreadNow = props.target.unread === true`
  if (!t.includes(anchor)) throw new Error('unreadNow anchor missing')
  t = t.replace(anchor, `  // Re-render on activity changes: the target's lamp can flip while the menu stays open.
  useSyncExternalStore(sessionActivity.subscribe, sessionActivity.revision)
  const alreadyWaiting = props.target.unread === true || sessionActivity.isFinished(props.target.sessionId)`)
  const labelOld = `      // One item, two directions: a card that already waits for review offers the opposite.
      label: t('menu.markUnread'),`
  if (!t.includes(labelOld)) throw new Error('rail menu label not found')
  t = t.replace(labelOld, `      // One item, two directions: a card that already waits for review offers the opposite.
      label: alreadyWaiting ? t('menu.markRead') : t('menu.markUnread'),`)
  const pickOld = `        const alreadyDone = props.target.unread === true || sessionActivity.isFinished(target)`
  if (!t.includes(pickOld)) throw new Error('rail menu pick not found')
  t = t.replace(pickOld, `        const alreadyDone = alreadyWaiting || props.target.unread === true || sessionActivity.isFinished(target)`)
  write(f, t)
}

// ---- 2) MapCanvas card menu: same reactive label ----
{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  const anchor = `      // One item, two directions: a card already waiting for review offers the opposite action.
      items.push({
        key: 'unread',
        icon: 'unread',
        label: t('menu.markUnread'),
        onPick: () => {
          close()
          if (card === undefined) return
          // Decided at click time: a render-time snapshot of the lamp went stale between opens.
          const alreadyDone = glowOf(card.sessionId) === 'done'`
  if (!t.includes(anchor)) throw new Error('MapCanvas unread menu anchor missing')
  t = t.replace(anchor, `      // One item, two directions: a card already waiting for review offers the opposite action.
      items.push({
        key: 'unread',
        icon: 'unread',
        label: glowOf(card.sessionId) === 'done' ? t('menu.markRead') : t('menu.markUnread'),
        onPick: () => {
          close()
          if (card === undefined) return
          // Decided at click time: a render-time snapshot of the lamp went stale between opens.
          const alreadyDone = glowOf(card.sessionId) === 'done'`)
  write(f, t)
}

// ---- 3) StatusRail recent cards: double click focuses the map, single click opens (same delay rule as the queue cards) ----
{
  const f = 'src/client/StatusRail.tsx'
  let t = read(f)
  const anchor = `  const lastTap = useRef<{ cardId: string; at: number } | null>(null)`
  if (!t.includes(anchor)) throw new Error('lastTap anchor missing')
  if (!t.includes('recentTapTimer')) {
    t = t.replace(anchor, anchor + `
  /** 「最近的任务」cards: single click opens after the same delay, a quick second click focuses. */
  const recentTap = useRef<{ cardId: string; at: number } | null>(null)
  const recentTapTimer = useRef<number | null>(null)`)
  }
  const oldClick = `                        () => { if (!recentDrag.shouldIgnoreClick()) props.onOpen(entry.cardId) },`
  if (!t.includes(oldClick)) throw new Error('recent onClick handler not found')
  t = t.replace(oldClick, `                        () => {
                          if (recentDrag.shouldIgnoreClick()) return
                          const now = Date.now()
                          const previous = recentTap.current
                          if (previous !== null && previous.cardId === entry.cardId && now - previous.at < 320) {
                            recentTap.current = null
                            if (recentTapTimer.current !== null) {
                              window.clearTimeout(recentTapTimer.current)
                              recentTapTimer.current = null
                            }
                            props.onFocus(entry.cardId)
                            return
                          }
                          recentTap.current = { cardId: entry.cardId, at: now }
                          if (recentTapTimer.current !== null) window.clearTimeout(recentTapTimer.current)
                          recentTapTimer.current = window.setTimeout(() => {
                            recentTapTimer.current = null
                            recentTap.current = null
                            props.onOpen(entry.cardId)
                          }, 240)
                        },`)
  write(f, t)
}
