import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b881 · ').join('b882 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.82'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.82`：**队列崩溃的真因拿到了**（界面红字报的）：`cannot get property "uiSession.sessionStatus" without inject`。0.3 的 cordis 对"读取未注入服务"直接抛错，而 `SidebarQueue` 通过 `services.ctx.get(\'uiSession\')` 只在外面套了 `?.`，抛错穿透 → 错误边界把整块队列吞掉（之前静默，所以只看到"侧栏没有"）。改：① `index.ts` 新增 `safeServiceGetter(ctx)`（try/catch 的 `ctx.get` 包装），`attachServices` 与晚绑定两处都换成它；② `SidebarQueue` 侧再加 `safeGet(services, \'uiSession\')` 双保险。副作用需注意：0.3 的客户端服务目录里**没有 uiSession**，所以状态灯退回「sessionActivity 标记 + summary.running」，不再有 completionUnread 那一档——下一步切到槽位标准 props 的 `useSessionStatus` 补回。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.81`').join('最新 `0.8.82`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
