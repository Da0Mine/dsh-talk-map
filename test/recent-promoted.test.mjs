const { computeRecentTasks } = await import('../src/client/recent-tasks.ts')
const now = Date.now()
const history = new Map([['a', now - 3000], ['b', now - 2000]])
const marks = new Map([['a', now - 1000], ['b', now - 500]])
const base = {
  cards: [{ cardId: 'card-a', sessionId: 'a' }, { cardId: 'card-b', sessionId: 'b' }],
  listed: new Set(),
  history,
  readMarks: marks,
  title: id => 'T-' + id,
  updatedAt: () => now,
  preview: () => undefined,
  limit: 30,
}
const plain = computeRecentTasks(base).map(r => r.sessionId)
const promoted = computeRecentTasks({ ...base, promoted: { cardId: 'x', sessionId: 'x', title: 'X', stamp: 0 } }).map(r => r.sessionId)
const promotedListed = computeRecentTasks({ ...base, listed: new Set(['x']), promoted: { cardId: 'x', sessionId: 'x', title: 'X', stamp: 0 } }).map(r => r.sessionId)
console.log(JSON.stringify({ plain, promoted, promotedListed }))
const ok = plain[0] === 'b' && promoted[0] === 'x' && promoted.includes('a') && !promotedListed.includes('x')
console.log(ok ? '全部通过' : '有断言失败')
process.exit(ok ? 0 : 1)
