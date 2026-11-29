import fs from 'node:fs'
const f = 'test/probe.mjs'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = lines.findIndex(line => line.includes('再次右键「标为未读」→ 标记被清除（存储层）'))
if (at < 0) throw new Error('check line missing')
lines[at + 1] = '    stillMarked === false,'
lines[at + 2] = '    `finished 仍含该会话: ${stillMarked} menu=${JSON.stringify(secondMenu ?? null)}`)'
// 删掉任何残留的多余行（原第 4 行）
while ((lines[at + 3] ?? '').trim().startsWith('`')) lines.splice(at + 3, 1)
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('已重写三行')
