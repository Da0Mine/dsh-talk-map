import fs from 'node:fs'
import zlib from 'node:zlib'

const trace = JSON.parse(zlib.gunzipSync(fs.readFileSync('D:/111临时文件/Trace-20261208T135803.json.gz')).toString('utf8'))
const events = Array.isArray(trace) ? trace : trace.traceEvents ?? []
const counts = new Map()
for (const e of events) { if (e.ph !== 'X' || !e.dur) continue; const k = `${e.pid}:${e.tid}`; counts.set(k, (counts.get(k) ?? 0) + 1) }
const mainKey = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
const main = events.filter(e => e.ph === 'X' && e.dur && `${e.pid}:${e.tid}` === mainKey).sort((a, b) => a.ts - b.ts)

const inside = (outer, inner) => outer !== inner && outer.ts <= inner.ts && outer.ts + outer.dur >= inner.ts + inner.dur
const parentOf = (target) => {
  let best = null
  for (const e of main) { if (!inside(e, target)) continue; if (best === null || e.dur < best.dur) best = e }
  return best
}

// 1) 主角：index-*.js:59 的匿名函数 —— 看它内部都调了什么
const hot = main.filter(e => e.name === 'FunctionCall' && (e.args?.data?.url ?? '').includes('index-Ciz7DZxv.js') && e.args?.data?.lineNumber === 59 && e.dur > 2000)
console.log('热函数调用次数:', hot.length, ' 单次时长(ms):', hot.slice(0, 10).map(e => Math.round(e.dur / 1000)))
if (hot.length > 1) {
  const gaps = []
  for (let i = 1; i < hot.length; i += 1) gaps.push(Math.round((hot[i].ts - hot[i - 1].ts) / 1000))
  gaps.sort((a, b) => a - b)
  console.log('相邻调用间隔中位数(ms):', gaps[Math.floor(gaps.length / 2)], ' 最小:', gaps[0], ' 最大:', gaps[gaps.length - 1])
}
const childNames = new Map()
for (const h of hot) {
  for (const e of main) {
    if (!inside(h, e)) continue
    const key = `${e.name}${e.name === 'FunctionCall' ? ' ' + (e.args?.data?.functionName ?? '?') + '@' + ((e.args?.data?.url ?? '').split('/').pop()) + ':' + (e.args?.data?.lineNumber ?? '?') : ''}`
    const cur = childNames.get(key) ?? { n: 0, dur: 0 }
    cur.n += 1
    cur.dur += e.dur
    childNames.set(key, cur)
  }
}
console.log('\n该热函数内部（按累计时长前 15）:')
for (const [key, v] of [...childNames.entries()].sort((a, b) => b[1].dur - a[1].dur).slice(0, 15)) {
  console.log('  ', (v.dur / 1000).toFixed(0).padStart(6), 'ms  x' + String(v.n).padStart(5), ' ', key)
}

// 2) 没有 JS 父节点的样式重算：往上看最近的祖先是谁
const mystery = main.filter(e => e.name === 'UpdateLayoutTree')
const anc = new Map()
for (const e of mystery) {
  let p = parentOf(e)
  let hops = 0
  while (p !== null && p.name === 'UpdateLayoutTree' && hops < 4) { p = parentOf(p); hops += 1 }
  const key = p === null ? '(none)' : p.name
  const cur = anc.get(key) ?? { n: 0, dur: 0 }
  cur.n += 1
  cur.dur += e.dur
  anc.set(key, cur)
}
console.log('\n样式重算的最近祖先:')
for (const [key, v] of [...anc.entries()].sort((a, b) => b[1].dur - a[1].dur).slice(0, 10)) {
  console.log('  ', (v.dur / 1000).toFixed(0).padStart(6), 'ms  x' + String(v.n).padStart(5), ' ', key)
}

// 3) 帧内动画事件
const anim = new Map()
for (const e of main) {
  if (!/Animation|Transition/.test(e.name)) continue
  const cur = anim.get(e.name) ?? { n: 0, dur: 0 }
  cur.n += 1
  cur.dur += e.dur ?? 0
  anim.set(e.name, cur)
}
console.log('\n动画/过渡事件:')
for (const [key, v] of [...anim.entries()].sort((a, b) => b[1].dur - a[1].dur).slice(0, 8)) {
  console.log('  ', (v.dur / 1000).toFixed(0).padStart(6), 'ms  x' + String(v.n).padStart(5), ' ', key)
}
