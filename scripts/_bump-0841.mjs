import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b840 · /g, 'b841 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.41'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.40`', '最新 `0.8.41`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.41`：右键「标记为待查看」仍然无效，改为**让结果自己说话**：菜单的 toast 现在写成 `已标为未读 · <id前6位>` 或 `标记未生效 · <id前6位>`（调用 `markFinished` 之后立即读 `isFinished`）。三种可能一次分清：无 toast = 点击没进处理函数；「标记未生效」= 存储层拒了；「已标为未读」但卡片无变化 = 渲染/灯位那条链。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
