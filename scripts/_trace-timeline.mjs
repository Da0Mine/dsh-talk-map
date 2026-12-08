import fs from 'node:fs'
import zlib from 'node:zlib'

const trace = JSON.parse(zlib.gunzipSync(fs.readFileSync('D:/111临时文件/Trace-20261208T135803.json.gz')).toString('utf8'))
const events = Array.isArray(trace) ? trace : trace.traceEvents ?? []
const counts = new Map()
for (const e of events) { if (e.ph !== 'X' || !e.dur) continue; const k = `${e.pid}:${e.tid}`; counts.set(k, (counts.get(k) ?? 0) + 1) }
const mainKey = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
const main = events.filter(e => e.ph === 'X' && e.dur && `${e.pid}:${e.tid}` === mainKey).sort((a, b) => a.ts - b.ts)
const t0 = main[0].ts
const span = (main[main.length - 1].ts + main[main.length - 1].dur - t0) / 1e6
console.log('录制区间', span.toFixed(2), 's')

const buckets = new Map()
const add = (sec, key, us) => {
  const row = buckets.get(sec) ?? { script: 0, style: 0, layout: 0, paint: 0, mine: 0, host: 0 }
  row[key] += us
  buckets.set(sec, row)
}
for (const e of main) {
  const sec = Math.floor((e.ts - t0) / 1e6)
  if (e.name === 'FunctionCall') {
    const url = e.args?.data?.url ?? ''
    add(sec, url.includes('client.js') ? 'mine' : 'host', e.dur)
  } else if (e.name === 'UpdateLayoutTree') add(sec, 'style', e.dur)
  else if (e.name === 'Layout') add(sec, 'layout', e.dur)
  else if (e.name === 'Paint') add(sec, 'paint', e.dur)
}
console.log('\n秒 | 宿主JS | 插件JS | 样式重算 | 布局 | 绘制 （ms）')
for (let s = 0; s < Math.min(12, Math.ceil(span)); s += 1) {
  const r = buckets.get(s) ?? { script: 0, style: 0, layout: 0, paint: 0, mine: 0, host: 0 }
  const f = (v) => String(Math.round(v / 1000)).padStart(5)
  console.log(String(s).padStart(2), '|', f(r.host), '|', f(r.mine), '|', f(r.style), '|', f(r.layout), '|', f(r.paint))
}

// 插件侧最热的几个函数（按 client.js 的 URL 分组）
const mine = new Map()
for (const e of main) {
  if (e.name !== 'FunctionCall' || !(e.args?.data?.url ?? '').includes('client.js')) continue
  const d = e.args?.data ?? {}
  const key = `${(d.functionName || '(anon)')} @ ${d.lineNumber ?? '?'}`
  const cur = mine.get(key) ?? { n: 0, dur: 0 }
  cur.n += 1
  cur.dur += e.dur
  mine.set(key, cur)
}
console.log('\n插件侧 Top 10:')
for (const [k, v] of [...mine.entries()].sort((a, b) => b[1].dur - a[1].dur).slice(0, 10)) {
  console.log('  ', (v.dur / 1000).toFixed(0).padStart(5), 'ms  x' + String(v.n).padStart(4), ' ', k)
}
