import fs from 'node:fs'
import zlib from 'node:zlib'

const file = 'D:/111临时文件/Trace-20261208T135803.json.gz'
const trace = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'))
const events = Array.isArray(trace) ? trace : trace.traceEvents ?? []

// 渲染主线程 = 事件最多的那条
const counts = new Map()
for (const e of events) {
  if (e.ph !== 'X' || !e.dur) continue
  const k = `${e.pid}:${e.tid}`
  counts.set(k, (counts.get(k) ?? 0) + 1)
}
const mainKey = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
const main = events.filter(e => e.ph === 'X' && e.dur && `${e.pid}:${e.tid}` === mainKey)
main.sort((a, b) => a.ts - b.ts)

// 1) JS 函数自己烧的时间（FunctionCall 事件自带 functionName/url）
const fn = new Map()
for (const e of main) {
  if (e.name !== 'FunctionCall' || !e.dur) continue
  const d = e.args?.data ?? {}
  const name = d.functionName || '(anonymous)'
  const url = (d.url ?? '').split('/').pop()
  const key = `${name} @ ${url}:${d.lineNumber ?? '?'}`
  const cur = fn.get(key) ?? { n: 0, dur: 0 }
  cur.n += 1
  cur.dur += e.dur
  fn.set(key, cur)
}
console.log('FunctionCall 合计次数', [...fn.values()].reduce((a, b) => a + b.n, 0))
console.log('\n按累计时间前 20 的 JS 函数:')
for (const [key, v] of [...fn.entries()].sort((a, b) => b[1].dur - a[1].dur).slice(0, 20)) {
  console.log('  ', (v.dur / 1000).toFixed(0).padStart(6), 'ms  x' + String(v.n).padStart(5), ' ', key)
}

// 2) 谁在触发 UpdateLayoutTree：找时间上包住它的最近的 FunctionCall
const layoutEvts = main.filter(e => e.name === 'UpdateLayoutTree')
const parentOf = (target) => {
  let best = null
  for (const e of main) {
    if (e === target || !e.dur) continue
    if (e.ts <= target.ts && e.ts + e.dur >= target.ts + target.dur) {
      if (best === null || e.dur < best.dur) best = e
    }
  }
  return best
}
const culprits = new Map()
for (const target of layoutEvts) {
  let p = parentOf(target)
  // 往上找到第一个带 functionName 的调用
  let guard = 0
  let named = null
  while (p !== null && guard < 12) {
    if (p.name === 'FunctionCall') { named = p; break }
    p = parentOf(p)
    guard += 1
  }
  const d = named?.args?.data ?? {}
  const key = named === null ? '(no JS parent)' : `${d.functionName || '(anonymous)'} @ ${(d.url ?? '').split('/').pop()}:${d.lineNumber ?? '?'}`
  const cur = culprits.get(key) ?? { n: 0, dur: 0 }
  cur.n += 1
  cur.dur += target.dur
  culprits.set(key, cur)
}
console.log('\n触发样式重算（UpdateLayoutTree）最多的 JS 调用:')
for (const [key, v] of [...culprits.entries()].sort((a, b) => b[1].dur - a[1].dur).slice(0, 12)) {
  console.log('  ', (v.dur / 1000).toFixed(0).padStart(6), 'ms  x' + String(v.n).padStart(4), ' ', key)
}
