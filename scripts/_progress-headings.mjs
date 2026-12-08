import fs from 'node:fs'
const f = 'PROGRESS.md'
let lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

const find = (pred, from = 0) => {
  for (let i = from; i < lines.length; i += 1) if (pred(lines[i])) return i
  return -1
}

// 1) 补回「已完成」标题：放在「当前目标」之后第一条 - 2026- 之前
if (find(l => l.trim() === '## 已完成') < 0) {
  const at = find(l => /^- 20\d\d-\d\d-\d\d/.test(l))
  if (at < 0) throw new Error('no entry found')
  lines.splice(at, 0, '## 已完成', '')
  console.log('补回 ## 已完成（行', at + 1, '）')
}

// 2) 补回「坑与未决」标题：放在「下一步」之后、第一条以 - ** 开头的经验条目之前
if (find(l => l.trim() === '## 坑与未决') < 0) {
  const next = find(l => l.trim() === '## 下一步')
  const at = find(l => /^- \*\*/.test(l), next)
  if (at < 0) throw new Error('no pitfall entry found')
  lines.splice(at, 0, '## 坑与未决', '')
  console.log('补回 ## 坑与未决（行', at + 1, '）')
}

fs.writeFileSync(f, lines.join('\n'), 'utf8')
