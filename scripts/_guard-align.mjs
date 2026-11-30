import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 去掉重复守卫
for (let i = lines.length - 1; i > 0; i -= 1) {
  if (lines[i].trim() === 'if (menuJustClosed()) return' && lines[i - 1].trim() === 'if (menuJustClosed()) return') {
    lines.splice(i, 1)
  }
}

// 每处 forget 前都要有守卫
for (let i = 0; i < lines.length; i += 1) {
  if (lines[i].includes('sessionActivity.forget(row.sessionId)')) {
    const indent = (lines[i].match(/^\s*/) ?? [''])[0]
    let j = i - 1
    while (j >= 0 && lines[j].trim() === '') j -= 1
    if (lines[j]?.trim() !== 'if (menuJustClosed()) return') {
      lines.splice(i, 0, `${indent}if (menuJustClosed()) return`)
      i += 1
    }
  }
}

fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('守卫已对齐到每处 forget')
