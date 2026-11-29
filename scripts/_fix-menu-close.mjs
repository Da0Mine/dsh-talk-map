import fs from 'node:fs'
const f = 'src/client/rail-menu.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = lines.findIndex(line => line.trim().startsWith("{ key: 'rename'"))
if (at < 0) throw new Error('rename line missing')
if (!/^\s{4}\},?\s*$/.test(lines[at - 1])) {
  lines.splice(at, 0, '    },')
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('补上数组项闭合')
}
