import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b826 · /g, 'b827 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.27'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.26`', '最新 `0.8.27`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.27`：① **正在查看的会话临时置顶**：`recent-tasks.ts` 新增 `promoted` 输入（当前会话的条目），只要它不在上方队列里（无灯/无草稿）就排到最近任务第一位；它本身不在历史里也会临时出现，切换会话后自动回到原位或消失。内侧栏用 `currentSessionId() ?? mainViewSessionId`，外侧栏用 `currentSessionId()`。② **滚动到最近任务时栏头改名**：两侧栏头改为 `position: sticky`，并监听滚动容器，当最近任务标题滚到顶时栏头文字从「队列中的任务」切成「最近的任务」，计数同步切换。实测（强制把面板压到 320px 制造滚动）：滚到底后栏头读到 `最近的任务`。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
