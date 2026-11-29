import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b834 · /g, 'b835 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.35'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.34`', '最新 `0.8.35`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.35`：① **外侧栏也能拿到"正在看谁"**：`MapCanvas` 现在每次解析出观看者就 `rememberOpenedSession()` 写给模块，外侧栏轮询读它——地图里判定本来就正确（瞄准镜可证），外侧照抄同一值，两侧不再各猜。② 两侧最近区**统一传 `manualOrder`**（`sharedOrder`，sessionId 语汇），队列区拖动会同时反映到最近区排序。③ 最近区的拖拽绑定撤掉（它与"按最后看完排序"互相覆盖，且外侧的绑定一直没生效）；拖动改序只作用于上方队列区。④ 新增「查看中」绿色小标记，显示在被提升到第一位的那张卡上——让"临时置顶是否发生"变成看得见的事实而不是猜测。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
