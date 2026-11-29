import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = lines.findIndex(line => line.trim().startsWith('manualOrder: [...queueOrder],'))
if (at < 0) throw new Error('manualOrder line missing')
const indent = (lines[at].match(/^\s*/) ?? [''])[0]
const extra = [
  `${indent}sessionIds: sessions.ids,`,
  `${indent}isHidden: sessionId => {`,
  `${indent}  const summary = sessions.byId[sessionId]`,
  `${indent}  if (summary === undefined) return false`,
  `${indent}  if (summary.origin === 'subagent') return true`,
  `${indent}  if (summary.blank === true) return true`,
  `${indent}  return archivedSessionIds.has(sessionId)`,
  `${indent}},`,
  `${indent}promoted: activeSession === undefined`,
  `${indent}  ? undefined`,
  `${indent}  : {`,
  `${indent}      cardId: Object.entries(canvasState.cards).find(([, card]) => card.sessionId === activeSession)?.[0] ?? activeSession,`,
  `${indent}      sessionId: activeSession,`,
  `${indent}      title: sessions.byId[activeSession]?.displayTitle`,
  `${indent}        ?? Object.values(canvasState.cards).find(card => card.sessionId === activeSession)?.title`,
  `${indent}        ?? activeSession,`,
  `${indent}      stamp: sessions.byId[activeSession]?.updatedAt ?? 0,`,
  `${indent}      ...(sessions.byId[activeSession]?.updatedAt !== undefined ? { updatedAt: sessions.byId[activeSession]!.updatedAt } : {}),`,
  `${indent}    },`,
]
lines.splice(at + 1, 0, ...extra)
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('外侧最近区：补 sessionIds / isHidden / promoted')
