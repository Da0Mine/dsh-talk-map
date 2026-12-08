import fs from 'node:fs'
import zlib from 'node:zlib'
const trace = JSON.parse(zlib.gunzipSync(fs.readFileSync('D:/111临时文件/Trace-20261208T135803.json.gz')).toString('utf8'))
const events = Array.isArray(trace) ? trace : trace.traceEvents ?? []
const hits = new Map()
for (const e of events) {
  const name = String(e.name ?? '')
  if (!/console|log|warn|message/i.test(name)) continue
  hits.set(name, (hits.get(name) ?? 0) + 1)
}
console.log('日志类事件:')
for (const [k, v] of [...hits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log('  ', k, 'x' + v)
// 取前几条带 message 的文本
const samples = events.filter(e => /console|log/i.test(String(e.name)) && (e.args?.data?.message ?? e.args?.message)).slice(0, 5)
console.log('\n样本:')
for (const s of samples) console.log('  ', String(s.args?.data?.message ?? s.args?.message).slice(0, 160))
