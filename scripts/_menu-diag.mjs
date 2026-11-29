import fs from 'node:fs'
const f = 'src/client/rail-menu.tsx'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  onPick: () => { sessionActivity.markFinished(props.target.sessionId); flash('已标为未读'); props.onChanged?.(); props.onClose() },`,
  `  onPick: () => {
    const target = props.target.sessionId
    sessionActivity.markFinished(target)
    // Diagnostic wording: tells whether the click reached the store at all.
    flash(\`\${sessionActivity.isFinished(target) ? '已标为未读' : '标记未生效'} · \${target.slice(0, 6)}\`)
    props.onChanged?.()
    props.onClose()
  },`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('菜单：诊断式提示')
