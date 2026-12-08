import fs from 'node:fs'

const f = 'PROGRESS.md'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 定位各小节
const idx = {}
for (let i = 0; i < lines.length; i += 1) {
  const m = /^## (.+)$/.exec(lines[i].trim())
  if (m) idx[m[1]] = i
}
const doneStart = idx['已完成'] + 1
const doneEnd = idx['进行中']

// 收集「已完成」下的条目（每条以 - 开头，可能多行续行）
const entries = []
let current = null
for (let i = doneStart; i < doneEnd; i += 1) {
  const line = lines[i]
  if (/^- /.test(line)) {
    if (current !== null) entries.push(current)
    current = [line]
  } else if (current !== null) {
    current.push(line)
  }
}
if (current !== null) entries.push(current)

const keep = 5
const keepers = entries.slice(0, keep)
const movers = entries.slice(keep)
const archiveFile = 'PROGRESS-ARCHIVE-2026-11.md'
const header = [
  '# PROGRESS 归档 — 2026-11',
  '',
  '本文件由 `PROGRESS.md` 的「已完成」小节按约定（只留最近 5 条）迁移而来，内容原样保留、未改写。',
  '',
]
const existing = fs.existsSync(archiveFile) ? fs.readFileSync(archiveFile, 'utf8').split(/\r?\n/) : null
const archiveBody = movers.map(group => group.join('\n')).join('\n')
if (existing === null) {
  fs.writeFileSync(archiveFile, [...header, archiveBody, ''].join('\n'), 'utf8')
} else {
  fs.writeFileSync(archiveFile, [...existing, archiveBody, ''].join('\n'), 'utf8')
}

// 重写 PROGRESS.md 的「已完成」段
const rebuilt = [
  ...lines.slice(0, doneStart),
  ...keepers.map(group => group.join('\n')).join('\n').split('\n'),
  '',
  ...lines.slice(doneEnd),
]
fs.writeFileSync(f, rebuilt.join('\n'), 'utf8')
console.log('保留', keepers.length, '条，迁出', movers.length, '条 →', archiveFile)
