import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b904 · ').join('b905 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.105'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-18 `0.8.105`：**地图突然多出 225 张卡（19 组重复）**。查 `~/.dsh/storages/talk_map.json`：225 张卡 `createdAt` 全是今天 10:30:20（19 张）与 10:31:57（206 张），`layoutMemory` 249 条里 225 条存着旧坐标（只有 75 张位置一致）→ 板子被清空后又被 auto-sync 重新导入（两次）。清空的来源是 0.8.98 加的 `ghost-prune`（按 `sessions.byId` 名单删卡，启动时名单是分批到的 → 全被当成「会话已不存在」删掉）。处理：① 移除 `startGhostPrune()` 挂载（index.ts），不再按名单扫删；② 新增 `src/client/board-repair.ts`：一次性（localStorage `dsh.talk-map.repair-20261218`）修复——同 sessionId 多卡保留最早一张、删掉重复；每张存活卡按 `layoutMemory` 还原旧坐标（`canvas.moveCards`）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.104`').join('最新 `0.8.105`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
