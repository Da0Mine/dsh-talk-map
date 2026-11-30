import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 重建 153–158 这几行（被误替换成了 try 块）
const start = 152 // 0-based: line 153
if (!lines[start].startsWith('function hydrate')) throw new Error('unexpected line 153: ' + lines[start])
const brokenEnd = lines.findIndex((line, index) => index > start && line.trim() === '}: void {')
if (brokenEnd < 0) throw new Error('broken tail not found')
lines.splice(start, brokenEnd - start + 1, 'function hydrate(): void {')
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('hydrate 声明已重建成单行')
