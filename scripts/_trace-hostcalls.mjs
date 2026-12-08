import fs from 'node:fs'
import zlib from 'node:zlib'
const trace = JSON.parse(zlib.gunzipSync(fs.readFileSync('D:/111临时文件/Trace-20261208T135803.json.gz')).toString('utf8'))
const events = Array.isArray(trace) ? trace : trace.traceEvents ?? []
const counts = new Map()
for (const e of events) { if (e.ph !== 'X' || !e.dur) continue; const k = `${e.pid}:${e.tid}`; counts.set(k, (counts.get(k) ?? 0) + 1) }
const mainKey = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
const main = events.filter(e => e.ph === 'X' && e.dur && `${e.pid}:${e.tid}` === mainKey).sort((a, b) => a.ts - b.ts)
const inside = (o, i) => o !== i && o.ts <= i.ts && o.ts + o.dur >= i.ts + i.dur

// 我们主动调进宿主的部分：client.js 函数内部、url 为宿主 index-*.js 的直接子调用
const mine = main.filter(e => e.name === 'FunctionCall' && (e.args?.data?.url ?? '').includes('client.js') && e.dur > 3000)
const rows = []
for (const m of mine) {
  let hostUs = 0
  for (const e of main) {
    if (e.name !== 'FunctionCall') continue
    if (!(e.args?.data?.url ?? '').includes('index-')) continue
    if (!inside(m, e)) continue
    hostUs += e.dur
  }
  rows.push({ name: (m.args?.data?.functionName || '(anon)') + '@' + (m.args?.data?.lineNumber ?? '?'), dur: m.dur, hostUs })
}
rows.sort((a, b) => b.hostUs - a.hostUs)
console.log('插件函数 → 其内部宿主 JS 耗时（>3ms 的调用，前 10）:')
for (const r of rows.slice(0, 10)) console.log('  ', String(Math.round(r.dur / 1000)).padStart(5), 'ms 其中宿主', String(Math.round(r.hostUs / 1000)).padStart(5), 'ms ', r.name)
console.log('合计: 插件调用', rows.length, '次，',
  Math.round(rows.reduce((a, r) => a + r.dur, 0) / 1000), 'ms；其中宿主',
  Math.round(rows.reduce((a, r) => a + r.hostUs, 0) / 1000), 'ms')
