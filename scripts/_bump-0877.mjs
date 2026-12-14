import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b876 · ').join('b877 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.77'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.77`：**侧栏整个消失**的处置。0.8.76 让 `attachServices` 真的跑起来后，队列开始用真实 store；0.3 的 `sessions.list` 形状与旧版不同（对象 vs 取值函数），`list.subscribe(...)` 在渲染期抛出 → React 把整列侧栏卸掉。改动：① 新增 `ErrorBoundary.tsx`，`MapToggleButton` 里只把 `<SidebarQueue/>` 包进边界（按钮本身留在外面），插件渲染出错最多自己消失，不再连坐宿主侧栏；② 新增 `normalizeStore()`（函数式 store 自动调用一次取对象）+ 三处订阅（sessions / uiSession.sessionStatus / workspaces）先用 `typeof subscribe/getSnapshot` 探针确认形状，形状不对退回静态快照。③ 之前的 `useObserved` 尝试会让探针用例「关着地图时跑完仍是待查看」掉红（150/151），已改回带探针的 `useSyncExternalStore`，`probe 151/151` 恢复。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.76`').join('最新 `0.8.77`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
