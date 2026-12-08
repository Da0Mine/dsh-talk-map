import fs from 'node:fs'
import zlib from 'node:zlib'

const file = 'D:/111临时文件/Trace-20261208T135803.json.gz'
const raw = zlib.gunzipSync(fs.readFileSync(file))
console.log('解压后', (raw.length / 1024 / 1024).toFixed(1), 'MB')
const trace = JSON.parse(raw.toString('utf8'))
const events = Array.isArray(trace) ? trace : trace.traceEvents ?? []
console.log('事件数', events.length)

// 找出渲染进程的主线程（最多 complete 事件的那条 thread）
const byThread = new Map()
for (const e of events) {
  if (e.ph !== 'X' || !e.dur) continue
  const key = `${e.pid}:${e.tid}`
  const cur = byThread.get(key) ?? { dur: 0, n: 0, name: e.name }
  cur.dur += e.dur
  cur.n += 1
  byThread.set(key, cur)
}
const threads = [...byThread.entries()].sort((a, b) => b[1].dur - a[1].dur).slice(0, 4)
console.log('\n最忙的线程:')
for (const [key, info] of threads) console.log(' ', key, info.n, '事件', (info.dur / 1000).toFixed(0), 'ms')

const [mainKey] = threads[0]
const main = events.filter(e => e.ph === 'X' && e.dur && `${e.pid}:${e.tid}` === mainKey)
main.sort((a, b) => a.ts - b.ts)

// self time：减去直接子事件（按时间包含关系）
const self = new Map()
let i = 0
const stack = []
for (const e of main) {
  while (stack.length > 0 && e.ts >= stack[stack.length - 1].end) stack.pop()
  const parent = stack[stack.length - 1]
  if (parent !== undefined) parent.childDur += e.dur
  const node = { ts: e.ts, end: e.ts + e.dur, childDur: 0, name: e.name, cat: e.cat }
  e.__node = node
  stack.push(node)
  const key = `${e.name} [${e.cat ?? ''}]`
  self.set(key, (self.get(key) ?? 0) + (e.dur - node.childDur))
}
// 重算：自时间 = dur - 子事件和（上一轮累加时子事件还没到齐，重新过一遍）
const self2 = new Map()
for (const e of main) {
  const node = e.__node
  const value = e.dur - node.childDur
  if (value <= 0) continue
  const key = `${e.name}`
  self2.set(key, (self2.get(key) ?? 0) + value)
}
const top = [...self2.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25)
console.log('\n按函数 self time 前 25:')
for (const [name, us] of top) console.log('  ', (us / 1000).toFixed(0).padStart(6), 'ms  ', name)

// 长任务
const longTasks = main.filter(e => /RunTask|ThreadController/.test(e.name) && e.dur > 50_000).map(e => Math.round(e.dur / 1000))
longTasks.sort((a, b) => b - a)
console.log('\n>50ms 任务数', longTasks.length, '最长的几个(ms):', longTasks.slice(0, 12))

// 关键类目
const cats = ['Layout', 'UpdateLayoutTree', 'Paint', 'PrePaint', 'Commit', 'Layerize', 'HitTest', 'FunctionCall', 'EventDispatch', 'TimerFire', 'FireAnimationFrame', 'GCEvent', 'V8.GCScavenger', 'ParseHTML', 'RecalculateStyles']
console.log('\n关键事件聚合:')
for (const c of cats) {
  const list = main.filter(e => e.name === c)
  if (list.length === 0) continue
  const total = list.reduce((a, e) => a + e.dur, 0)
  console.log('  ', c.padEnd(20), String(list.length).padStart(5), '次', (total / 1000).toFixed(0).padStart(6), 'ms')
}
