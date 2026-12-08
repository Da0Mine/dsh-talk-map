import fs from 'node:fs'

const f = 'PROGRESS.md'
let t = fs.readFileSync(f, 'utf8')

const resume = `## 恢复块
- 目标：dsh-talk-map（DSH 对话地图插件）持续迭代；npm \`dsh-talk-map\` 最新 \`0.8.70\`，仓库 Da0Mine/dsh-talk-map
- 当前阶段：性能收尾——修「打开地图后几秒内点击/拖动无响应」；0.8.64–0.8.70 已连续六版，仍差用户实测反馈
- 已完成（本轮）：① 0.8.67 修「右键标为待查看、真去查看后样式不消失」（侧栏打开会话改 acknowledge + readOverride 不再被 unread=false 提前解除）；② 0.8.64–0.8.66 开图性能（虚拟化阈值 30 / 自动同步延后 / 卡片 memo / 相机改 ref / 手势期间暂停预热）；③ 0.8.68 分页挂载**被证伪并回退**（0.8.69）；④ 0.8.70 折叠卡片不再进入节点模型
- 下一步：请用户给一条 F12 → Performance 录制（打开地图 + 3 秒），确认那条长任务是否在宿主侧（\`layout.selectPanel\` 卸载对话视图）；若确认在宿主，本插件不再改渲染，改为向宿主 issue 反馈
- 决策：① 手动标记只由 acknowledge（打开会话）或「再次运行」解除，\`forget\` 永不解除；② 不在插件里加会饿死一次性任务的节流门（自动同步曾被 probe 打红）；③ 分页挂载这类「视觉上看得见代价」的方案不做，除非有实测收益
- 未决风险：\`?queue=1\` 离线 harness 只有 11 个真实会话，灌进去的卡片会被 \`visibleCards\` 过滤，因此**无法离线复现 100+ 张的真实板子**，开图卡顿只能靠用户体感确认
- 关键文件：\`src/client/MapCanvas.tsx\`（节点模型/相机 ref/自动同步）、\`src/client/session-activity.ts\`（标记状态机）、\`src/client/SidebarQueue.tsx\`（外侧栏点击）、\`src/client/talk-map.module.css\`（毛玻璃/描边）、\`src/client/interaction.ts\`（手势信号）
- 验证：\`node test/probe.mjs\` 151/151；\`node test/unread-mainview.test.mjs\`、\`node test/unread-lazy.test.mjs\` 全通过；发布链 npm + GitHub release 资产均 200/201
`

// 替换恢复块
t = t.replace(/## 恢复块[\s\S]*?\n\n## 当前目标/, resume + '\n## 当前目标')

// 当前目标 / 下一步 / 坑与未决 同步到当下
t = t.replace(/## 当前目标[\s\S]*?\n## 已完成/, `## 当前目标

- 让「打开地图」在 100+ 卡片板子上立刻可交互；若根因在宿主面板切换，则给出证据并停止在插件侧盲改。

`)
t = t.replace(/## 下一步[\s\S]*?\n## 坑与未决/, `## 下一步

- 等用户提供开图时的 F12 Performance 录制；若最长任务落在宿主 \`selectPanel\`/对话视图卸载，则把结论写进「坑与未决」并向宿主侧反馈，不再改插件渲染。

`)
fs.writeFileSync(f, t, 'utf8')
console.log('恢复块/目标/下一步已更新')
