import fs from 'node:fs'
import zlib from 'node:zlib'
const trace = JSON.parse(zlib.gunzipSync(fs.readFileSync('D:/111临时文件/Trace-20261208T135803.json.gz')).toString('utf8'))
const events = Array.isArray(trace) ? trace : trace.traceEvents ?? []
const counts = new Map()
for (const e of events) { if (e.ph !== 'X' || !e.dur) continue; const k = `${e.pid}:${e.tid}`; counts.set(k, (counts.get(k) ?? 0) + 1) }
const mainKey = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
const main = events.filter(e => e.ph === 'X' && e.dur && `${e.pid}:${e.tid}` === mainKey).sort((a, b) => a.ts - b.ts)

const recalc = main.filter(e => e.name === 'UpdateLayoutTree')
const elems = recalc.map(e => (e.args?.elementCount ?? e.args?.beginData?.elementCount ?? 0))
elems.sort((a, b) => b - a)
console.log('样式重算次数', recalc.length, '元素数分布 前 15:', elems.slice(0, 15).join(', '))
const big = recalc.filter(e => (e.args?.elementCount ?? 0) > 500)
console.log('重算元素 >500 的次数:', big.length)
for (const b of big.slice(0, 5)) console.log('  ', Math.round(b.dur / 1000), 'ms  元素', b.args?.elementCount, ' 时间', ((b.ts - main[0].ts) / 1e6).toFixed(2) + 's')
const paints = main.filter(e => e.name === 'Paint').map(e => e.dur)
console.log('\nPaint 次数', paints.length, '总', Math.round(paints.reduce((a, b) => a + b, 0) / 1000), 'ms 最大', Math.round(Math.max(...paints) / 1000), 'ms')
