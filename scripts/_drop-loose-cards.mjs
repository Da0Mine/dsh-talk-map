import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')

// 1) stop auto-importing sessions that belong to no workspace (the loose grid)
const start = t.indexOf(`    // Sessions with no workspace frame at all (created outside a known workspace, or a`)
const end = t.indexOf(`    if (Object.keys(added).length > 0) canvas.addCards(added)
    }`, start)
if (start < 0 || end < 0) throw new Error('loose auto-import block not found')
t = t.slice(0, start) + `    // 0.8.106: sessions with NO workspace membership are no longer auto-imported. The old
    // "loose row" branch gave every orphan session (one-off test runs, failed turns) a card in a
    // grid under the board — after the 2026-12-18 wipe that grid covered the whole map.
` + t.slice(end)

// 2) one-time cleanup of the loose cards that were already created
const anchor = `  // Auto-sync: every imported folder pulls in the sessions of its workspace that`
if (!t.includes(anchor)) throw new Error('auto-sync anchor not found')
const cleanup = `  // One-time cleanup (2026-12-18): drop cards whose session belongs to no workspace at all —
  // the "loose" cards the removed auto-import branch created. Workspace cards stay.
  const looseCleanedRef = useRef(false)
  useEffect(() => {
    if (looseCleanedRef.current) return
    if (canvasState.phase !== 'ready' || !workspacesReady) return
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem('dsh.talk-map.drop-loose-20261218') === '1') {
        looseCleanedRef.current = true
        return
      }
    } catch { /* storage blocked: still clean once per mount */ }
    looseCleanedRef.current = true
    for (const [cardId, card] of Object.entries(canvasState.cards)) {
      if (sessionWs.get(card.sessionId) === undefined) canvas.removeCard(cardId)
    }
    try { localStorage.setItem('dsh.talk-map.drop-loose-20261218', '1') } catch { /* ignore */ }
  }, [canvasState.phase, canvasState.cards, workspacesReady, sessionWs])

${anchor}`
t = t.replace(anchor, cleanup)
fs.writeFileSync(f, t, 'utf8')
console.log('MapCanvas patched: loose auto-import removed + one-time loose cleanup')
