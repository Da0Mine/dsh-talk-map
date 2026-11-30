import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b855 · ').join('b856 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.56'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.55`').join('最新 `0.8.56`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.56`：清理 —— 移除「调试」按钮与调试面板（`DebugPanel.tsx` 已入回收区 batch `20261130T091945600Z-bcce`），保留轻量 `debug-log.ts`（仅内存环形缓冲，供 `session-activity` 的释放路径打点）。`probe 151/151`、`unread-mainview` / `unread-lazy` 单测通过。**「标为未读」问题的完整根因链见 `## 坑与未决` 小节。**',
].join('\n')
p = p.replace('## 已完成', entry)

// 坑与未决：把这轮踩过的真实原因按层记下来
const pit = [
  '## 坑与未决',
  '',
  '### 「标为未读」为什么折腾了十几版（2026-11-30 结案）',
  '',
  '真实原因一共有 **7 层**，每一层单独都能让标记"看起来没反应"，而且都不会报错、probe 也照不到：',
  '',
  '| # | 层次 | 具体 |',
  '| - | ---- | ---- |',
  '| 1 | 参数丢失 | 外侧 `computeRecentTasks` 调用早期删"合成条目"时把 `promoted` / `sessionIds` / `isHidden` 一起删了——可选参数默认 undefined，静默失效 |',
  '| 2 | 应用顺序 | `manualOrder` 在"按最后看完排序"之前应用，随后被排序整个覆盖 → 拖动/顺序永远无效 |',
  '| 3 | 改错文件 | 真正的 `lampOf` 在 `SidebarQueue.tsx`（5 参），我改的是 `recent-tasks.ts` 里同名/不存在的函数 → `manualUnread`/`forcedRead` 从未参与判定 |',
  '| 4 | 发布被阻断 | `markFinished` 里 `persist(); publish()`，而 `persist` 写 localStorage；`finished` 积到 500+ 条（大量 `mnemon-run`）撞配额 → throw → publish 永不执行，内存有标记、界面全是旧快照 |',
  '| 5 | 订阅失效 | 订阅依赖 Set 对象身份，改为 `revision` 计数器 + 直接读集合 |',
  '| 6 | 自动释放规则越权 | `shownAgain`（每次都算"又看了一次"）、`cameBackToIt`（正在看的会话必然 mainView>0，开关地图就释放）、`readElsewhere`（聚焦时宿主 completionUnread 置 false）——三条都把手动标记吃掉 |',
  '| 7 | **真凶：forget** | 侧栏卡片点击处理器会 `sessionActivity.forget(id)`（本意"会话没了/归档"），点菜单那一下后紧跟的 click 落到卡片上 → 同一秒把刚写的标记连已读记录一起清掉。日志 `release forget <id>` 直接点名 |',
  '',
  '**教训**：这 7 层里没有一层会抛错或让 probe 变红；只有"把状态打出来看"能定位。中途我几次按假设改规则（0.8.32 换判定来源、0.8.54 加时间守卫）都失败，0.8.54 的守卫还把正常点开卡片拦了、被 probe 抓到后回退。最终靠 `build`/`instance`/`mark finished=…manual=…`/`release …` 四行日志收口。',
  '',
  '**遗留**：`finished` 里有 500+ 条 `mnemon-run` 子代理 id，是配额压力的来源；如需清理，按前缀过滤历史（未做，等用户决定）。',
].join('\n')
p = p.replace('## 坑与未决', pit)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
