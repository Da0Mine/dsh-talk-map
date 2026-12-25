# dsh-talk-map 进度

## 恢复块
- 目标：dsh-talk-map（DSH 对话地图插件）持续迭代；npm `dsh-talk-map` 最新 `0.8.124`，仓库 Da0Mine/dsh-talk-map
- 当前阶段：性能收尾——修「打开地图后几秒内点击/拖动无响应」；0.8.64–0.8.70 已连续六版，仍差用户实测反馈
- 已完成（本轮）：① 0.8.67 修「右键标为待查看、真去查看后样式不消失」（侧栏打开会话改 acknowledge + readOverride 不再被 unread=false 提前解除）；② 0.8.64–0.8.66 开图性能（虚拟化阈值 30 / 自动同步延后 / 卡片 memo / 相机改 ref / 手势期间暂停预热）；③ 0.8.68 分页挂载**被证伪并回退**（0.8.69）；④ 0.8.70 折叠卡片不再进入节点模型
- 下一步：请用户给一条 F12 → Performance 录制（打开地图 + 3 秒），确认那条长任务是否在宿主侧（`layout.selectPanel` 卸载对话视图）；若确认在宿主，本插件不再改渲染，改为向宿主 issue 反馈
- 决策：① 手动标记只由 acknowledge（打开会话）或「再次运行」解除，`forget` 永不解除；② 不在插件里加会饿死一次性任务的节流门（自动同步曾被 probe 打红）；③ 分页挂载这类「视觉上看得见代价」的方案不做，除非有实测收益
- 未决风险：`?queue=1` 离线 harness 只有 11 个真实会话，灌进去的卡片会被 `visibleCards` 过滤，因此**无法离线复现 100+ 张的真实板子**，开图卡顿只能靠用户体感确认
- 关键文件：`src/client/MapCanvas.tsx`（节点模型/相机 ref/自动同步）、`src/client/session-activity.ts`（标记状态机）、`src/client/SidebarQueue.tsx`（外侧栏点击）、`src/client/talk-map.module.css`（毛玻璃/描边）、`src/client/interaction.ts`（手势信号）
- 验证：`node test/probe.mjs` 151/151；`node test/unread-mainview.test.mjs`、`node test/unread-lazy.test.mjs` 全通过；发布链 npm + GitHub release 资产均 200/201

## 当前目标

- 让「打开地图」在 100+ 卡片板子上立刻可交互；若根因在宿主面板切换，则给出证据并停止在插件侧盲改。


## 已完成
- 2026-12-08 `0.8.70`：按用户思路做「折叠卡片默认不进模型」。此前折叠到堆叠格子里的卡片仍以 `hidden: true` 留在 `liveNodes`（React Flow 不渲染 DOM，但仍要为它们构造 data、参与依赖比较与边过滤）。现在在 `cardNodes` 的 `.map` 之前先 `.filter(([cardId]) => !foldedSet.has(cardId))`，这些卡片**完全不出现在节点模型里**；当文件夹变大（`foldedSet` 缩小）或打开堆叠抽屉时会自然重新构建。配合虚拟化阈值 30，板子上真正进入 React Flow 的只剩「视口内 + 未折叠」的卡片。`probe 151/151`（「装不下时出现堆叠格子」用例仍通过）。

- 2026-12-06 `0.8.69`：**回退 0.8.68 的分页挂载**（用户反馈无改善、且卡片一张张出现）。`MapCanvas` 恢复 `nodes = isSelecting ? frozen : liveNodes` 一次性挂载，`BOOT_NODE_*` / `mountLimit` 全部移除；bundle 831.7 → 830.9 kB，`probe 151/151`。结论记录：分页挂载这条假设**被证伪**——开图后几秒的"点击无响应"不是我们挂载卡片的成本。下一步未定，可能方向：宿主 `selectPanel` 切面板时卸载整个对话视图（长会话卸载/重建开销在宿主侧，插件改不到），需要用户给一条 F12 Performance 录制才能定位。

- 2026-12-06 `0.8.68`：针对"开图后几秒内点击卡片完全没反应"——根因是**一次性挂载**：100+ 张卡在同一次 commit 里全部 mount（每张都有辉光/图标/事件），主线程被占住 1–2 秒，这期间输入事件排不上队。改成分页挂载：首帧只挂 `BOOT_NODE_PAGE = 24` 张，其余每次空闲帧（`requestIdleCallback`，兜底 120ms 定时器）补 `BOOT_NODE_STEP = 40` 张，直到全部就位；`isSelecting` 冻结快照的逻辑不变。卡片 ≤24 时行为与之前完全一致（`probe 151/151` 未受影响），板子大时首帧可交互。

- 2026-12-03 `0.8.67`：修「右键标为待查看后，真去查看它、样式却不消失」。两处原因：① 外侧栏卡片点击处理器调的是 `sessionActivity.forget()`（语义是"会话没了/归档"），而 0.8.55 让 forget 保留手动标记 → 打开会话这条"读过了"的路径根本没清标记。改为主调用 `acknowledge()`（三处：队列行 click / keydown / 最近行 click），与地图里 `openSession` 一致。② `observe` 里"宿主 unread 变 false 时清 `readOverride`"这条会让下一次 tick 的 unread=true 立刻把手动标记重新导入（点开→清掉→一秒后又亮）。现在只有「这轮又跑起来」才解除 readOverride。验证：加测试探针（仅 `?queue=1` 生效）`window.__activity` 暴露 finished/manualUnread/readOverride/lastUnread；离线精确点击被标记的那张卡：`finished/mаnual` 由 `[s5]` 变空、`readOverride=[s5]`、存储 `finished: {}`。`probe 151/151`、两个 unread 单测通过。

- 2026-12-01 `0.8.66`：给"开图后几秒内拖动仍卡"补上**手势感知**：新增 `src/client/interaction.ts`——全局 passive 监听 `pointerdown / pointermove / wheel / keydown` 记录最后交互时间，`isInteracting(600)` 判断是否正处于手势中。预览预热（每 1.2s 起一次 Host 读取、读完 setState）在手势期间直接顺延 600ms，不再和拖动抢同一帧提交；相机 ref 与 `onMove` 保持 0.8.65 的行为。自动同步**没有**加这个门（一次性任务，probe 里连续鼠标事件会让它被永久推迟 → 「新建的对话排到文件夹最前」「装不下时出现堆叠格子」两条直接失败），已回退。实测：`probe 151/151`；30 步拖拽平移长任务 0、渲染帧 70。

























































## 进行中

无。

## 下一步

- 等用户提供开图时的 F12 Performance 录制；若最长任务落在宿主 `selectPanel`/对话视图卸载，则把结论写进「坑与未决」并向宿主侧反馈，不再改插件渲染。



## 坑与未决

- **开图卡顿的实测归因（2026-12-08，用户 F12 trace）**：`Trace-20261208T135803.json.gz`（9.71s，158672 事件）解析结论——① **没有任何长阻塞任务**：>50ms 的任务只有 8 个，最长 256ms；② 主线程在开图后 2–4s 持续 ~50–70% 占用：宿主 `index-*.js` JS 500ms/s、样式重算 170–200ms/s、绘制 220–240ms/s；③ 插件侧（`client.js`）只有 20–85ms/s，全部插件调用内部嵌套的宿主 JS 为 **0ms**；④ 样式重算 542 次中 64 次影响 >500 元素，出现「每 ~100ms 重算 ~991 元素」的规律（典型的父级 CSS 变量/类切换的广域失效）；⑤ 2264 次 `V8StackTraceImpl::capture` 全部来自宿主 bundle 的 microtask 链——录音时 DevTools 的异步栈采样开销，不是代码问题。**结论：这不是本插件画布的成本，是宿主切面板后的重渲染 + 广域样式失效**；插件侧 0.8.64–0.8.70 的优化到此为止，除非有宿主侧的对比数据。
- **开图后几秒无响应：插件侧假设已连续被证伪**（0.8.64–0.8.70）：虚拟化阈值、自动同步延后、卡片 memo、相机 ref、手势暂停预热、分页挂载、折叠卡片出模型，全部改过；用户反馈「没区别」，且分页挂载反而让卡片一张张出现（已回退）。目前最强假设是宿主 `layout.selectPanel()` 切面板时卸载整个对话视图（长会话卸载/重建在宿主侧），**没有 F12 Performance 录制之前不再盲改渲染**。
- **别在固定 CDP 端口上"等到有响应就开始操作"**：那可能是别人的浏览器/宿主窗口。必须校验身份并开新页；停本地静态服务前先确认没有界面正在加载它（否则 ERR_CONNECTION_REFUSED 会把整个 Desktop 带下去）。

- `useEffect` 依赖写 `[props]` 等于"每次渲染都跑"：函数组件 props 每次都是新对象。改动对话框/弹层时一律用 ref 持有回调 + `[]`。
- 按文本锚点打补丁容易切在块内嵌套的 `: null}` 上，删代码块一律按行号定位后用 splice。
- npm 发布：token 存在（granular，90 天，All packages，读写 + 绕过 2FA），发布时需带 `--//registry.npmjs.org/:_authToken=`。
- git push 常报 `schannel: server closed abruptly`，重试几次或加 `-c http.sslBackend=schannel` 可过。

## 关键文件

- `src/client/RenameDialog.tsx` / `src/client/DigestDialog.tsx` — 本次修复点
- `src/client/MapCanvas.tsx` — 画布、卡片数据、右键菜单
- `src/client/StatusRail.tsx` — 地图内左侧状态栏（队列列表 + 拖拽避让）
- `src/client/SidebarQueue.tsx` — 原生侧栏里的队列（挂在 sidebar.footer.action）
- `src/client/SpawnPreview.tsx` — 连线分叉面板（摘要 / 当前上下文 / 完整对话）
- `src/host/routes.ts` / `src/host/store.ts` — 宿主路由与边 schema
- `scripts/copy-host.mjs` — 构建后半段（dist → lib）
- `test/probe.mjs` — 148 项端到端自检
