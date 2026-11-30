const mod = await import('../src/client/recent-tasks.ts')
const lampOf = mod.lampOf
const summary = { id: 's1', running: false, blank: false, updatedAt: 1 }
const status = { completionUnread: true }
const r1 = lampOf('s1', status, summary, new Set(), new Map())
const r2 = lampOf('s1', status, summary, new Set(), new Map(), new Set(), new Set(['s1']))
const r3 = lampOf('s1', status, summary, new Set(), new Map(), new Set(['s1']))
console.log(JSON.stringify({ baseline: r1, forcedRead: r2, manual: r3 }))
