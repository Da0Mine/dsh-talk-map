import fs from 'node:fs'
import zlib from 'node:zlib'

const trace = JSON.parse(zlib.gunzipSync(fs.readFileSync('D:/111临时文件/Trace-20261208T135803.json.gz')).toString('utf8'))
const events = Array.isArray(trace) ? trace : trace.traceEvents ?? []
const counts = new Map()
for (const e of events) { if (e.ph !== 'X' || !e.dur) continue; const k = `${e.pid}:${e.tid}`; counts.set(k, (counts.get(k) ?? 0) + 1) }
const mainKey = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
const main = events.filter(e => e.ph === 'X' && e.dur && `${e.pid}:${e.tid}` === mainKey).sort((a, b) => a.ts - b.ts)

const inside = (o, i) => o !== i && o.ts <= i.ts && o.ts + o.dur >= i.ts + i.dur
const parentOf = (t) => { let best = null; for (const e of main) { if (!inside(e, t)) continue; if (best === null || e.dur < best.dur) best = e } return best }
const chain = (t, depth = 6) => { const out = []; let p = parentOf(t); let n = 0; while (p !== null && n < depth) { const d = p.args?.data ?? {}; out.push(`${p.name}${p.name === 'FunctionCall' ? '(' + (d.functionName || '?') + '@' + ((d.url ?? '').split('/').pop()) + ':' + (d.lineNumber ?? '?') + ')' : ''}`); p = parentOf(p); n += 1 } return out }

// 谁在不停抓调用栈
const captures = main.filter(e => e.name === 'V8StackTraceImpl::capture')
console.log('抓栈次数:', captures.length)
const byCaller = new Map()
for (const c of captures) {
  const ch = chain(c, 4)
  const key = ch.slice(0, 3).join(' ← ')
  byCaller.set(key, (byCaller.get(key) ?? 0) + 1)
}
console.log('\n抓栈的调用链（前 8）:')
for (const [key, n] of [...byCaller.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log('  x' + String(n).padStart(5), key)

// console 事件
const cons = main.filter(e => /Console|Log|Warn|Error/i.test(e.name))
console.log('\n可能的日志/警告事件:', cons.length)
const consTypes = new Map()
for (const e of cons) consTypes.set(e.name, (consTypes.get(e.name) ?? 0) + 1)
for (const [k, v] of [...consTypes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log('  ', k, 'x' + v)

// 无 JS 父的样式重算：时间分布（是不是均匀每帧）
const noJs = []
for (const e of main.filter(e => e.name === 'UpdateLayoutTree')) {
  let p = parentOf(e); let n = 0
  let hasJs = false
  while (p !== null && n < 8) { if (p.name === 'FunctionCall') { hasJs = true; break } p = parentOf(p); n += 1 }
  if (!hasJs) noJs.push(e)
}
console.log('\n无 JS 父的样式重算:', noJs.length, '次，总', Math.round(noJs.reduce((a, e) => a + e.dur, 0) / 1000), 'ms')
const gaps = []
for (let i = 1; i < noJs.length; i += 1) gaps.push((noJs[i].ts - noJs[i - 1].ts) / 1000)
gaps.sort((a, b) => a - b)
if (gaps.length > 0) console.log('相邻间隔 中位', Math.round(gaps[Math.floor(gaps.length / 2)]), 'ms  最小', Math.round(gaps[0]), '最大', Math.round(gaps[gaps.length - 1]))

// 该窗口内事件名 TOP
const names = new Map()
for (const e of noJs) { const p = chain(e, 2)[0] ?? '(none)'; names.set(p, (names.get(p) ?? 0) + 1) }
console.log('\n它们的父事件:')
for (const [k, v] of [...names.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log('  ', k, 'x' + v)
