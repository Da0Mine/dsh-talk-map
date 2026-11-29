import fs from 'node:fs'
const f = 'test/probe.mjs'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 1) 第二次点击的菜单项名称回到「标为未读」
for (let i = 0; i < lines.length; i += 1) {
  if (lines[i].includes("await clickMenuItem('标为已读')")) {
    lines[i] = lines[i].replace("'标为已读'", "'标为未读'")
  }
}

// 2) 修掉多余的 `)}`)`
for (let i = 0; i < lines.length; i += 1) {
  if (lines[i].includes('finished 仍含该会话')) {
    lines[i] = lines[i].replace(/\}`\)\`\)$/, '})')
  }
}

fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('probe: 已修')
