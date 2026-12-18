import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b905 · ').join('b906 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.106'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-18 `0.8.106`：**「覆盖在地图上的很多条不同对话」= 无工作区归属的 loose 卡**。查 `talk_map.json`：206 张卡里 174 张属于 13 个工作区框，**32 张 `sessionWs` 为 undefined**（会话不在 workspace.json 的任何 workspace 里；例如用户点名的 `session-e281fd7b-49da-4163-9c67-5409f16523d5` 是未归属会话，卡片 (272,880)，10:31 由 auto-sync 生成）。来源是 0.8.25 的 auto-sync「loose row」分支：给所有无工作区会话在板子下方铺网格（`x=(i%4)*(CARD_W+GAP_X), y=bottom+…`）——0.8.98 清卡后它把 32 个孤儿会话重新铺满地图。处理：① 删除 auto-sync 的 loose 分支（不再为无工作区会话建卡）；② 加一次性清理（localStorage `dsh.talk-map.drop-loose-20261218`）：`sessionWs.get(sessionId) === undefined` 的卡 `canvas.removeCard`，工作区卡保留。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.105`').join('最新 `0.8.106`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
