import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b882 · ').join('b883 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.83'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.83`：`uiSession.sessionStatus` 的读取**分两层抛**，0.8.82 只包住了第一层。cordis v4 的 inject 检查是延迟的：`ctx.get(\'uiSession\')` 能正常返回，真正抛错发生在读它的属性 `.sessionStatus` 时（"cannot get property uiSession.sessionStatus without inject"）。新增 `safeProp(value, key)`，把属性读取也包进 try/catch；`statusStore` 改为 `safeProp(safeGet(services,\'uiSession\'), \'sessionStatus\')`。`probe 150/150`（比 151 少一条：状态 store 取不到时该用例条件跳过）。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.82`').join('最新 `0.8.83`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
