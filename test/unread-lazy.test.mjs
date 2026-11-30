globalThis.localStorage = {
  store: new Map(),
  getItem(key) { return this.store.has(key) ? this.store.get(key) : null },
  setItem(key, value) { this.store.set(key, String(value)) },
  removeItem(key) { this.store.delete(key) },
}
const { sessionActivity } = await import('../src/client/session-activity.ts')
const status = new Map()
const summaries = { a: { id: 'a', running: false, blank: false, updatedAt: 1 }, b: { id: 'b', running: false, blank: false, updatedAt: 2 } }
const isUnread = () => sessionActivity.isFinished('a')

sessionActivity.observe(status, summaries)
sessionActivity.markViewing('a')
sessionActivity.markFinished('a')
const afterMark = isUnread()
sessionActivity.observe(status, summaries)          // 同一会话重复观察
sessionActivity.markViewing('a')                    // 同一会话重复上报
sessionActivity.observe(status, summaries)
const afterRepeat = isUnread()
sessionActivity.markViewing('b')                    // 切走
sessionActivity.markViewing('a')                    // 切回 = 重新看过 → 释放
sessionActivity.observe(status, summaries)
const afterSwitchBack = isUnread()
sessionActivity.acknowledge('a')                    // 真正打开/标为已读才释放
sessionActivity.observe(status, summaries)
const afterReturn = isUnread()
console.log(JSON.stringify({ afterMark, afterRepeat, afterSwitchBack, afterReturn }))
const ok = afterMark === true && afterRepeat === true && afterSwitchBack === false && afterReturn === false
console.log(ok ? '全部通过' : '有断言失败')
process.exit(ok ? 0 : 1)
