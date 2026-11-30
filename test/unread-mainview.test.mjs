globalThis.localStorage = {
  store: new Map(),
  getItem(key) { return this.store.has(key) ? this.store.get(key) : null },
  setItem(key, value) { this.store.set(key, String(value)) },
  removeItem(key) { this.store.delete(key) },
}
const { sessionActivity } = await import('../src/client/session-activity.ts')
const status = new Map()
const mainView = { a: { id: 'a', running: false, blank: false, updatedAt: 1, retainedBy: { mainView: 1 } } }
// 模拟：地图打开（epoch+1）→ 标记正在看的会话 → 再来几拍观察
sessionActivity.beginPanelSession()
sessionActivity.markViewing('a')
sessionActivity.markFinished('a')
const rightAfter = sessionActivity.isFinished('a')
sessionActivity.observe(status, mainView)
sessionActivity.observe(status, mainView)
sessionActivity.beginPanelSession()   // 再开一次地图
sessionActivity.observe(status, mainView)
const afterTwoObserves = sessionActivity.isFinished('a')
const manual = sessionActivity.manualSnapshot().has('a')
// 宿主侧 completionUnread true→false 也不该抹掉手动标记
const unreadStatus = new Map([['a', { completionUnread: true }]])
sessionActivity.observe(unreadStatus, mainView)
sessionActivity.observe(new Map([['a', { completionUnread: false }]]), mainView)
const afterHostFlip = sessionActivity.isFinished('a')
// forget（侧栏卡片点击 / 会话移除）不该清掉手动标记
sessionActivity.forget('a')
const afterForget = sessionActivity.isFinished('a')
sessionActivity.acknowledge('a')      // 真正打开它才释放
sessionActivity.observe(status, mainView)
const afterAck = sessionActivity.isFinished('a')
console.log(JSON.stringify({ rightAfter, afterTwoObserves, afterHostFlip, afterForget, manual, afterAck }))
const ok = rightAfter === true && afterTwoObserves === true && afterHostFlip === true && afterForget === true && manual === true && afterAck === false // forget 不清手动标记
console.log(ok ? '全部通过' : '有断言失败')
process.exit(ok ? 0 : 1)
