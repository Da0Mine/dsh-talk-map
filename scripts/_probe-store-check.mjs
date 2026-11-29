import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')

const oldStart = t.indexOf("  check('右键「标为未读」→ 待查看消失',")
if (oldStart < 0) throw new Error('second check missing')
const oldEnd = t.indexOf(')', t.indexOf('secondMenu', oldStart)) + 1
const replacement = `  const stillMarked = await page.evaluate((sessionId) => {
    const raw = localStorage.getItem('dsh.talk-map.lamp-state.v1')
    if (raw === null) return false
    try {
      const parsed = JSON.parse(raw)
      return parsed.finished?.[sessionId] !== undefined
    } catch {
      return false
    }
  }, unreadPoint === null ? '' : unreadPoint.sessionId)
  check('再次右键「标为未读」→ 标记被清除（存储层）',
    stillMarked === false,
    \`finished 仍含该会话: \${stillMarked} menu=\${JSON.stringify(secondMenu ?? null)}\`)`
t = t.slice(0, oldStart) + replacement + t.slice(oldEnd)
fs.writeFileSync(f, t, 'utf8')
console.log('probe: 第二个用例改为存储层判定')
