globalThis.localStorage = {
  store: new Map(),
  getItem(k) { return this.store.has(k) ? this.store.get(k) : null },
  setItem(k, v) { this.store.set(k, String(v)) },
  removeItem(k) { this.store.delete(k) },
}
const { sessionActivity } = await import('../src/client/session-activity.ts')
sessionActivity.observe(new Map(), { a: { id: 'a', running: false, blank: false, updatedAt: 1 } })
sessionActivity.markFinished('a')
const afterMark = JSON.parse(localStorage.getItem('dsh.talk-map.lamp-state.v1') ?? '{}').finished
sessionActivity.acknowledge('a')
const afterAck = JSON.parse(localStorage.getItem('dsh.talk-map.lamp-state.v1') ?? '{}').finished
console.log(JSON.stringify({ afterMark, afterAck, inMemory: [...sessionActivity.getSnapshot()] }))
