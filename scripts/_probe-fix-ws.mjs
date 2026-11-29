import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`    afterRead = await readChip(unreadPoint.sessionId)\n    ws?.write?.(JSON.stringify({ secondMenu }))`, `    afterRead = await readChip(unreadPoint.sessionId)`)
t = t.replace(
  `  check('右键「标为已读」→ 待查看消失',
    afterRead === null || afterRead.kind !== 'done',
    \`\${JSON.stringify(afterRead)}\`)`,
  `  check('右键「标为已读」→ 待查看消失',
    afterRead === null || afterRead.kind !== 'done',
    \`\${JSON.stringify(afterRead)} menu=\${JSON.stringify(secondMenu ?? null)}\`)`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('已修正')
