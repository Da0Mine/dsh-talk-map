import fs from 'node:fs'
const f = 'src/client/recent-tasks.ts'
let t = fs.readFileSync(f, 'utf8')

// 取出 manualOrder 块
const start = t.indexOf('  if (input.manualOrder !== undefined')
const end = t.indexOf('  const seenAt = (sessionId: string): number =>', start)
if (start < 0 || end < 0) throw new Error('manualOrder block not found')
const block = t.slice(start, end)
t = t.slice(0, start) + t.slice(end)

// 放到按"最后看完"排序之后（否则顺序被排序覆盖，拖动看起来无效）
const sortLine = `  rows.sort((a, b) => seenAt(b.sessionId) - seenAt(a.sessionId))\n`
if (!t.includes(sortLine)) throw new Error('sort line missing')
t = t.replace(sortLine, sortLine + block)
fs.writeFileSync(f, t, 'utf8')
console.log('manualOrder 移到排序之后')
