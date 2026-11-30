import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 真正的"玻璃感"来自这条内发光：26px/64px 的白色 inset 洗白
const start = lines.findIndex((line, index) => index > 2700 && line.trim() === '.statusRailPanel {')
if (start < 0) throw new Error('panel glow rule not found')
let end = start
for (let i = start; i < lines.length; i += 1) {
  if (lines[i].trim() === '}') { end = i; break }
}
const replacement = [
  '.statusRailPanel {',
  '  /* Plain hairline edge only. The old inset white wash (26px/64px) was what still read as a',
  '     frosted, hazy panel after the backdrop-filter was removed. */',
  '  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);',
  '}',
]
lines.splice(start, end - start + 1, ...replacement)
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('内发光洗白已改为细边框（行', start + 1, '）')
