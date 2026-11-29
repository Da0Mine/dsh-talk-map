import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 1) 摘出 orderedWithViewing 块（从 const 到以 `  }, [ordered, props.currentSessionId])` 结尾）
const start = lines.findIndex(line => line.includes('const orderedWithViewing = useMemo'))
let end = -1
for (let i = start; i < lines.length; i += 1) {
  if (lines[i].includes('}, [ordered, props.currentSessionId])')) { end = i; break }
}
if (start < 0 || end < 0) throw new Error('block not found')
const block = lines.slice(start, end + 1)
lines.splice(start, end - start + 1)

// 2) 插到 ordered 的 deps 行之后
const depsAt = lines.findIndex(line => line.includes('}, [order, props.entries])'))
if (depsAt < 0) throw new Error('ordered deps not found')
lines.splice(depsAt + 1, 0, '', ...block)
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('orderedWithViewing 移到 ordered 之后')
