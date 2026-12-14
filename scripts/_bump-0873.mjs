import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b872 · ').join('b873 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.73'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.73`：继续适配 0.3.0-rc.2 的**数据面**。① 客户端 `inject` 补上 `layout` 与 `uiWorkspace`：0.3 的 cordis 服务在未声明注入时 `ctx.get()` 拿不到，`openMapPanel()` 因此静默失败（表现为"地图打不开"）。② 宿主队列路由的标题/时间改从 **title 投影**读：0.3 把标题从 `SessionHeader` 移到 `title` 投影（`sessionQuery.readTitleSnapshots()`，值形如 `{session, title:{title, updatedAt}}`），旧代码读 `header.title`/`header.updatedAt` 恒为空 → 卡片显示原始 session id。现在按 `readTitleSnapshots` 批量取，失败再回退 header 字段。`probe 151/151`；`lib/index.js` 可加载。**需重启 DSH**。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.72`').join('最新 `0.8.73`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
