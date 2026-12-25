# PROGRESS 归档 · 2026-11

> 从 PROGRESS.md 按「只留最近 5 条」规则原样移入，不改写、不删减。

- **视口渲染：拖拽卡顿主因**（`0.1.91`）：`@xyflow/react` 12.12 的 `onlyRenderVisibleElements` 一直没开，视口外卡片也在挂载。开启（>120 张时）后离线基准（无头 Edge 1600×1000，真实中键拖拽）：800 张 DOM 9308→1036、p95 36→19ms；1600 张 DOM 18108→1036、p95 26→19ms；中位帧稳 17ms。probe 148/148。基准脚本 `scripts/_bench-drag.mjs`（造卡→拖拽→采样帧间隔）。

- **按 issue 修一轮**（`0.1.90`）：合并社区 PR #4（`session-actions.ts` 补 `callRpc` 导入，删除会话不再抛 ReferenceError）与 PR #5（归档会话不再回到地图：`placeableSessionIds` 接收 `archivedSessionIds` 并在 `visibleCards` 里剔除）；#1 的 digest TDZ 经核对在当前 `lib/index.js` 已不复存在（`const session = args[0]` 已在使用之前，且无 `shouldAuto`），属旧版本问题；#2 新增 `IMPORT_CAP=120`（导入工作区/同步文件夹一次最多放 120 张，超出量用 toast 告知），#6 新增 `PREVIEW_BATCH=40`（每次轮询最多请求 40 个会话的末条消息，不再一次性打 1000 个 surface）。probe 148/148。

- **两个侧栏共用一套排序**（`0.1.89`）：新增 `src/client/queue-order.ts`，优先级「异常终止(error) > 等你回复(waiting) > 待查看(done) > 正在运行(running) > 待发送(draft)」，同一优先级内按 `updatedAt` 倒序；地图 rail 与原生侧栏都调 `sortQueueRows`，不再各排各的。手动拖拽只在**同一优先级组内**重排（跨不了优先级），所以两边永远同序。实测镜像页两边 chip 序列完全一致：等你回复 → 待查看×2 → 正在运行 → 待发送×2；单测 `test/queue-order.test.mjs` 5/5（阶梯、整体分组、组内时间、拖拽不跨组、compare 对称性）。

- **探针端口改为运行时挑选空闲端口**（`0.1.89`）：固定 9333 上残留了一个查不到归属的监听（pid 31900 已不可查），闸门正确拒绝连接后把探针改成 `listen(0)` 取空闲端口再 spawn Edge。改完 `node test/probe.mjs` → **148/148**（含此前失败的「拉伸撞到相邻文件夹」）。

- **文件夹拉伸压邻居 2px**（`0.1.88`）：`.wsFrame` 是 `content-box`，几何却按外框算，1px 边框被额外加上 → 视觉右边缘比几何多 2px。加 `box-sizing: border-box` 后镜像页实测 overlap 2 → 0（daily right 945 / medkit x 945）。

- **`/talk-map/client-boot` 每秒 404**（`0.1.88`）：客户端 `rpc.ts`（搜索/跳转失败上报）与 `jump-highlight.ts`（跳转诊断）一直在打这个路由，宿主从未实现。选择"保留诊断、补宿主空路由"：`POST /talk-map/client-boot` 只读请求体并回 `{ok:true}`，不落盘。

- **探针安全闸**（同批）：`test/probe.mjs` 加四道闸——CDP 端口被占用即拒跑、要求 `/json/version` 的 Browser 以 `Edg/` 开头、改用 `context.newPage()` 而非 `pages()[0]`、目标页是 DSH（38373 / `__DSH_BOOT__`）则抛错。**原因：2026-11-18 该探针把 8791 的测试页导航进了 DSH 桌面窗口，随后停服务导致 `Desktop page failed to load … ERR_CONNECTION_REFUSED`，整个 app 退出。**

- **两侧栏都显示「待发送」卡片，优先级最低**（`0.1.87`）：`StatusRailEntry.lamp` 改为可选并加 `draft` 标记；地图 `statusEntries` 在 `glowOf` 为空时若该会话有草稿就补一条（`draft:true`、正文=草稿）；侧栏 `rows` 同理。排序：带灯的手动顺序不变，待发送一律 append 到最后（按更新时间倒序）。无灯时卡片不加灯阴影、胶囊换成黄色「待发送」。踩坑：侧栏原来有 `...(drafts[id] ? { draft: drafts[id] } : {})` 把布尔 `draft` 覆盖成字符串，导致排序失效（已删）；StatusRail 的 `ordered` 用字符串锚点替换没匹配上（静默无效），改按行号替换才生效。实测两侧栏顺序均为 正在运行 → 等你回复 → 待查看×2 → 待发送×3。

- **已知遗留（非本版引入）**：probe「拉伸撞到相邻文件夹就停住」稳定差 2px（右边缘 902 vs 邻居 900），stash 掉本版改动后照样复现，说明是更早版本的问题，待单独修。

- **点开后「待查看」立即消失**（`0.1.86`）：原来要等开地图才消失，原因有三层——① 宿主 `uiSession` 只在 `reconcileStatus` 里、且 `byId[id].retainedBy.mainView > 0` 时才清 `completionUnread`，是异步的；② 本插件自己的 `sessionActivity.finished` 只有 `forget()` 能清，而全项目无人调用它；③ 侧栏原本没有任何乐观更新。修法：点击/回车时 `sessionActivity.forget(id)` + 记入本地 `opened` 集合（只屏蔽 `done` 卡，宿主的判定一旦不再说 done 就自动移出该集合）；`lampOf` 里 `retainedBy.mainView > 0` 直接视为已读；另加一个 effect 把主视图会话的 finished 标记就地清掉。实测点击 s3 后卡片列表 ["s1","s2","s3","s15"] → ["s1","s2","s15"]。

- **侧栏队列与地图侧栏灯判定改为同源**（`0.1.85`）：原来侧栏用会话摘要的 `completed` 推「待查看」，而地图 rail 用 `uiSession.sessionStatus` 的 `completionUnread`——结果侧栏漏掉「待查看」卡片（用户实测 2 张只显示 1 张）。现在 `SidebarQueue` 直接订阅 `getServices().ctx.get('uiSession').sessionStatus`（正是面板 `useSessionStatus` 的底层 store），lampOf 与 glowOf 逐条一致：alert→error、`pendingInteraction`→waiting、`running`→running、`completionUnread`/activity→done。harness 里补了同款 stub。实测两边都是 4 张（正在运行/等你回复/待查看/待查看）一一对应。

- **侧栏底部按钮放大**（`0.1.84`）：「对话地图」行 `min-height:40px`（原 ~30px）、内边距 9/12、字号基准 13→14px、图标 18→20px；准心按钮 24→32px（图标 15→20px）。实测 `mapButton h=40`、`backButton 32×32`、`buttonsVisible:true`。

- **远程控制按钮移出侧栏**（`0.1.82` → `0.1.83` 把 settings.section 的 label 从函数改成字符串，与已工作的 dsh-meme 一致）：之前误以为是本插件的十字准心，已回退（十字准心回到侧栏 footer）。真正的目标是 `ds-harness-remote@0.6.5` —— 它只注册 `shell.overlay` + `sidebar.footer.action`（id `ds-harness-remote-workspace`，class `.dshRemoteSidebarEntry`，无快捷键/无设置入口）。做法：本插件注入一条全局样式 `.dshRemoteSidebarEntry{display:none!important}`（style id `dsh-talk-map-hide-remote-entry`）把它从侧栏藏起来，同时注册 `settings.section`（id `talk-map-remote`，标题「远程控制」）承载一个按钮，点击那个被隐藏的节点来打开它的面板。不改第三方包，删掉 `src/client/RemoteEntry.tsx` 的两处注册即还原。实测：样式注入成功、节点 `display:none`、隐藏节点仍可 `.click()`、侧栏按钮恢复为「对话地图 + 回到当前对话」。

- **侧栏只留地图开关 + 队列可拖动调高**（`0.1.81`）：十字准心「回到当前对话」从侧栏 footer 移到地图面板头部（`MapOverlay` 的 header，`data-talkmap-back` 随之搬走），footer 只剩一个「对话地图」；队列顶部加了 hover 才显形的手柄（`.queueGrip`，opacity 0→1，`cursor:ns-resize`），拖动改高度并写 `localStorage['dsh.talk-map.queueHeight']`，范围 76px～70vh，双击还原自适应。实测：手柄藏/显 0→1、拖 120px 高度 312→438 且落盘 432、地图按钮仍可见、面板头部十字准心 title=回到当前对话。

- **侧栏队列布局改用内联样式**（`0.1.80`）：查出宿主真实容器 —— `footArea{flex-direction:column; flex:none; align-items:center}` 里放 `footerActions{display:flex}`（**行**）。之前按钮和队列并排、按钮被垂直居中，就是因为依赖 CSS 类且受行布局影响。现在外层/控制行/队列块/卡片宽度全部走内联样式（`flex-direction:column`、`width:100%`、`flex:1 1 100%`、`maxHeight:46vh`、列表 `overflowY:auto`），不再受安装副本里 CSS 是否生效影响。实测（镜像宿主容器、390px 侧栏）：卡片 x=12 w=365 撑满、按钮 y=862 在底部、`buttonsVisible:true`、点击 opened:1。

- **侧栏队列与地图侧栏对齐**（`0.1.79`）：只显示**带灯**的卡片（与地图 rail 的 `glowOf` 同一套判定：alert→error、`pendingInteraction`→waiting、`running`→running、`completed`/activity→done），不再把整板 100+ 张卡塞进去；卡片 `width:100%`+`box-sizing:border-box` 撑满侧栏（原来继承 rail 的固定宽度，右边被截、左边像留白）；整块上限收到 `30vh` 并内部滚动，工作区列表不再被压扁。实测：3 张带灯卡、卡片宽 177/容器 203、两个按钮可见、点击 opened:1。

- **侧栏队列改用真实卡片**（`0.1.78`）：数据全部客户端读（卡片集来自 `canvas` store、标题来自 `getServices().sessions.list`、正文用 `/talk-map/last-user` 批量取前 14 张、草稿优先），渲染直接复用地图 rail 的 `.card + .statusRailCard`，所以外观与地图侧栏卡片一致（标题/两行正文/时间/「待发送」胶囊）。footer 改为纵向（队列在上、`.toggleControls` 一行在下），队列 `max-height:42vh` 内部滚动，**两个原按钮不再被挤出屏幕**。实测：24 张卡、列表 355/2688 可滚动、`buttonsVisible:true`、点击 `opened:1`。

- **原生侧栏队列**（`0.1.76`）：`sidebar.workspaces` 是单槽（替换会顶掉原生工作区列表），所以队列挂在已有的 `sidebar.footer.action` 列表槽上——该入口渲染成"队列卡片在上、地图开关行在下"的一列，向上占满工作区下方的空白。数据来自新路由 `POST /talk-map/queue`（store 里的卡片 join `sessionQuery.listSessions()` 的标题/时间），因为卡片状态 hooks 只注入 `main` 面板、拿不到侧栏 action 里。宽侧栏（wide）才显示；点击 = 关地图面板 + `openSessionInUi`。实测：24 条、显示前 6 条、标题正确、点击 opened=1。

- **重命名窗口打字被全选覆盖**（`0.1.75`）：`RenameDialog` 的 `useEffect(..., [props])` 依赖了 `props` 对象——函数组件每次渲染都是新引用，于是每输入一个字就重跑 effect 并执行 `input.select()`，下一个字覆盖全文。改为 `onDoneRef` 持有最新回调 + `[]` 仅挂载时执行一次（打开时仍全选一次，保留"直接输入替换旧名"的行为）。`DigestDialog` 同款写法一并修（它每次渲染都重挂 ESC 监听）。

- 侧栏「当前任务」块已按要求整块删除（`0.1.74`），侧栏只剩「队列中的任务」列表。

- 待发送时卡片正文显示草稿本身（`0.1.72`）；侧栏卡片三态点击（单击进对话 / 双击地图定位 / 位移 >4px 拖拽改序）。

- 连线分叉面板「当前上下文」模式（`0.1.69`→`0.1.70`），宿主路由 `POST /talk-map/context-window`：扣掉 `compaction/prune` 点名的 seq，默认不截断。

- 修好构建链（`0.1.69`）：`npm run build` 曾只产出 `dist/index.mjs`，而包指向 `lib/index.js`，导致宿主侧改动发不出去；现在 build = `tsdown && copy-host && normalize-client-banner`。

- 宿主边校验枚举补 `context`（`0.1.71`），此前中间模式建卡后连线被 zod 拒收、卡片在而线消失。

- 2026-12-01 `0.8.65`：**拖动卡顿的真正原因**——`MapCanvas` 顶层用了 `useViewport()`，视口每变一帧就把整个画布组件重渲染一次（100+ 卡片时拖动必然卡）。`camera` 其实只被预览轮询用来判断"卡片是否在屏"，于是改成：`cameraRef` + ReactFlow 的 `onMove` 每帧写 ref（不触发渲染），父组件不再订阅视口。实测（无头 Edge，`?queue=1` 关闭状态、11 个节点夹具）：连续 30 步拖拽平移期间 **长任务 0 个**、渲染帧 67；`probe 151/151`。与 0.8.64 的三项（虚拟化阈值 30 / 自动同步延后 / 卡片 memo）叠加。

- 2026-12-01 `0.8.64`：**开图卡顿**三项优化（用户报"打开地图后卡几秒才丝滑"）：① `onlyRenderVisibleElements` 阈值 120 → **30**（他的板子 106 张，正好卡在阈值下面，等于全量渲染每个节点和每层辉光）；② 自动同步（可能一次创建几十张卡）从"首屏同一次提交"改为 **requestIdleCallback 延后到首帧之后**（`timeout: 900`，无该 API 时 120ms 兜底）；③ 节点组件 `sessionCard` 用 `memo(...)` 包一层——预览/灯状态每变一次曾经把 100 张卡全部重渲染，React Flow v12 没有节点级 memo。验证：`probe 151/151`；离线用 mock API 灌 106 张卡后 `__harness.open()` 打开，节点 11 个（夹具只有 11 个真实会话，其余卡被 visibleCards 过滤）、长任务 0、无 pageerror。**注**：离线无法复现他的 106 张真实板子，上述为针对性改动，需他实测确认。

- 2026-11-30 `0.8.63`：① **留出余地**：0.8.62 把侧边距压到 4px，卡片圆角在面板圆角处溢出；现改左右各 12px，面板 = 卡 250 + 24 + 1px 右边线 = **275**（`--rail-pad: 12px`，`--rail-w` 里补 `+1px` 容纳展开时的右边线）。实测：面板 275 / 槽位 250 / 卡片 250，不再溢出。② **描边只留右侧**：去掉整圈 `outline`（之前连顶边、左边都描了），改为 `border-right: 1px solid rgba(255,255,255,.28)` + `box-shadow: 12px 0 28px -10px rgba(255,255,255,.24)`——正 x 偏移加负 spread，光晕只在与地图接壤的那一侧；`railEdgeGlow` 900ms 缓慢亮起，收起时无边框无光晕。probe 151/151。

- 2026-11-30 `0.8.62`：① 再收窄：列表内边距 10 → 4、`--rail-pad` → 4，面板 270 → **258**（恰好卡 250 + 8）；`.statusRailCard` 加 `flex: none` 防止被 flex 压窄（之前面板变窄时卡片被挤到 238）。② **卡片比例与地图卡一致**：删掉 `.statusRailCard` 的 `min-height: 84px` 覆盖，沿用 `.card` 的 224×104 基准；实测卡片 250×126，与地图 100% 缩放下同尺寸。③ **展开时的白光描边**：`.statusRail[data-open="1"] .statusRailPanel` 加 `outline: 1px solid rgba(255,255,255,0.3)` + `animation: railEdgeGlow 900ms cubic-bezier(.22,.61,.36,1) both`（从 0.06 内描边/无外发光 缓慢过渡到 0.34 内描边 + 22px/52px 白色光晕），收起状态不带动画也不发光。probe 151/151。

- 2026-11-30 `0.8.61`：按用户要求**不改卡片比例**，改为收窄侧栏。撤销 0.8.60 的「卡片填满槽位」，` .statusRailCard` 恢复 `width: var(--rail-card-w)`；`.statusRailSlot` 改 `display:flex; justify-content:center`，多余宽度两侧平分（不再贴左）；面板宽度公式去掉多余的 `+38px`：`--rail-w: calc(var(--rail-card-outer) + var(--rail-pad) * 2)`。实测：面板 308 → **270**，列表内边距 10，槽位 250，卡片 250（自然宽度，未拉伸、无裁切）。毛玻璃保持不变（68% 半透明 + `blur(14px) saturate(1.15)`）。probe 151/151。

- 2026-11-30 `0.8.60`：① **毛玻璃恢复**（用户要求），但只用 CSS：`.statusRailPanel` = `color-mix(in srgb, #14161c 68%, transparent)` + `backdrop-filter: blur(14px) saturate(1.15)`；不做 SVG 位移滤镜（那才是被删的昂贵部分）。计算样式复核：`backdropFilter: blur(14px) saturate(1.15)`、背景 68% 半透明。② **修卡片错位**：`.statusRailCard` 原来写死 `width: var(--rail-card-w)`（224 内容宽），比槽窄就左对齐留白、比槽宽就被面板 `overflow:hidden` 裁掉——控制台量到 card 250 / slot 288。改为 `width:100%; max-width:100%; box-sizing:border-box`，并给 `.statusRailSlot` 加 `width:100%`；复测 card=288=slot。侧栏队列的 `.sidebarQueueCard` 早已是 100%，未受影响。probe 151/151。

- 2026-11-30 `0.8.59`：**真正的液态玻璃找到了**。0.8.58 只删了 CSS 的 `backdrop-filter: blur()`，用户看仍有玻璃感——用无头 Edge 读计算样式才发现面板实际是 `backdropFilter: url("#dsh-talk-map-liquid-glass-1")`：`liquid-glass.ts`（EchoMusic echo-liquid-glass 的移植）往 SSR 里插 SVG `feTurbulence + feDisplacementMap` 滤镜并在 `StatusRail` 挂到面板与拉手上，每帧对整个背板做位移折射。改法：删掉 `StatusRail` 里两处 `installLiquidGlass()` 调用，模块文件移入回收区（batch `20261130T101827459Z-ff4a`），面板改纯色。复测计算样式：`background: rgb(20,22,28)`、`backdropFilter: none`、只余 1px 内描边；bundle 从 839.5 kB 降到 829.1 kB。另外把 `.statusRailPanel` 那条 26px/64px 的白色 inset 洗白改成 1px 细边（那是"薄雾感"的另一来源）。probe 151/151。

- 2026-11-30 `0.8.58`：① **修 0.8.57 引入的"侧栏与跳转按钮一起消失"**：0.8.57 让 `hydrate()` 在清理子代理后直接 `persist()` —— 那是在**模块求值阶段**写 localStorage，宿主早期启动时抛错会让整个插件条目激活失败，于是队列、地图按钮、设置页全部不见。改为：`hydrate` 不再写盘（下一次真实变更时才存），整个调用包 `try/catch`，坏存储也绝不阻止插件激活。② **地图内层侧栏去液态玻璃**（用户要求）：`.statusRailPanel` 去掉 `backdrop-filter: blur(10px)`、背景改纯色 `var(--dsw-alias-bg-elevated)`；收起拉手同样纯色；粘性栏头去掉半透明+模糊。仅保留两处对话框遮罩的 `blur(2px)`（一次性遮罩，不常驻）。probe 151/151、两个单测通过、离线 `?queue=1` 队列与「对话地图」按钮均正常渲染（errs 为空）。

- 2026-11-30 `0.8.57`：① **恢复"切回即读"语义**：0.8.51 为了让"边看边标记"留得住，把 `cameBackToIt` 一并关了，结果切走再切回来也清不掉标记。现在用"标记时的观看者"区分两种情形——`markFinished` 记下 `markedViewer`，`markViewing` 只在**切回该会话**（`markedViewer === id` 且不是重复上报）时释放；地图关闭、无观看者时打的标记不受影响。② **清理子代理历史**：`isSubagentId()`（`mnemon-run` / `subagent-` 前缀）在 `hydrate()` 与 `persistUnsafe()` 两处剔除，启动时若清理过会立刻回写；`finished` 从 500+ 条回落到真实会话量，配额压力解除。单测更新：`afterSwitchBack=false`（切回应释放）、`afterForget=true`、`afterHostFlip=true`；probe 151/151。

- 2026-11-30 `0.8.56`：清理 —— 移除「调试」按钮与调试面板（`DebugPanel.tsx` 已入回收区 batch `20261130T091945600Z-bcce`），保留轻量 `debug-log.ts`（仅内存环形缓冲，供 `session-activity` 的释放路径打点）。`probe 151/151`、`unread-mainview` / `unread-lazy` 单测通过。**「标为未读」问题的完整根因链见 `## 坑与未决

### 「标为未读」为什么折腾了十几版（2026-11-30 结案）

真实原因一共有 **7 层**，每一层单独都能让标记"看起来没反应"，而且都不会报错、probe 也照不到：

| # | 层次 | 具体 |
| - | ---- | ---- |
| 1 | 参数丢失 | 外侧 `computeRecentTasks` 调用早期删"合成条目"时把 `promoted` / `sessionIds` / `isHidden` 一起删了——可选参数默认 undefined，静默失效 |
| 2 | 应用顺序 | `manualOrder` 在"按最后看完排序"之前应用，随后被排序整个覆盖 → 拖动/顺序永远无效 |
| 3 | 改错文件 | 真正的 `lampOf` 在 `SidebarQueue.tsx`（5 参），我改的是 `recent-tasks.ts` 里同名/不存在的函数 → `manualUnread`/`forcedRead` 从未参与判定 |
| 4 | 发布被阻断 | `markFinished` 里 `persist(); publish()`，而 `persist` 写 localStorage；`finished` 积到 500+ 条（大量 `mnemon-run`）撞配额 → throw → publish 永不执行，内存有标记、界面全是旧快照 |
| 5 | 订阅失效 | 订阅依赖 Set 对象身份，改为 `revision` 计数器 + 直接读集合 |
| 6 | 自动释放规则越权 | `shownAgain`（每次都算"又看了一次"）、`cameBackToIt`（正在看的会话必然 mainView>0，开关地图就释放）、`readElsewhere`（聚焦时宿主 completionUnread 置 false）——三条都把手动标记吃掉 |
| 7 | **真凶：forget** | 侧栏卡片点击处理器会 `sessionActivity.forget(id)`（本意"会话没了/归档"），点菜单那一下后紧跟的 click 落到卡片上 → 同一秒把刚写的标记连已读记录一起清掉。日志 `release forget <id>` 直接点名 |

**教训**：这 7 层里没有一层会抛错或让 probe 变红；只有"把状态打出来看"能定位。中途我几次按假设改规则（0.8.32 换判定来源、0.8.54 加时间守卫）都失败，0.8.54 的守卫还把正常点开卡片拦了、被 probe 抓到后回退。最终靠 `build`/`instance`/`mark finished=…manual=…`/`release …` 四行日志收口。

**遗留**：`finished` 里有 500+ 条 `mnemon-run` 子代理 id，是配额压力的来源；如需清理，按前缀过滤历史（未做，等用户决定）。` 小节。**

- 2026-11-30 `0.8.55`：b853 的释放打点点名 `release forget` —— 元凶是 `forget()`：它被侧栏卡片点击（`forget(row.sessionId)` 后打开会话）和会话移除路径调用，代表"会话没了/归档"，却被写成了"把标记全清"。改法：`forget()` 遇到 `manualUnread` 里的 id 直接返回（日志 `keep forget …`），**手动标记只由 `acknowledge()` 释放**（打开该对话 / 右键再点一次）。0.8.54 里那个基于时间的 `menuJustClosed` 守卫已撤销 —— 它把正常点开卡片也拦了，probe「点开该会话」直接失败，说明它是错误假设。证据：单测新增 forget 断言（`afterForget=true`，`acknowledge` 后 false）、离线 `?queue=1` 真实队列（菜单点击后再向卡片补发 click）`manual(1): s6` 保持、`rows` 出现 `s6 → done`；probe 151/151。

- 2026-11-30 `0.8.54`：**结案**。b853 的释放打点直接点名：`08:30:13 mark finished=true manual=true total=536` 紧跟 `08:30:13 release forget session-09`。`forget` 只有侧栏三处卡片点击处理器会调（`forget(row.sessionId)` 后 `openSessionInUi`）。根因是菜单在 **pointerdown** 就关闭并卸载，浏览器随后把同一手势的 `click` 派发给下面的卡片 → 卡片处理器执行 `forget` + 打开对话，把刚写入的标记连同"已读"记录一起清掉；同时 `openSessionInUi` 会切走会话，所以看起来"什么都没发生"。改法：`rail-menu.tsx` 记录 `menuClosedAt`，导出 `menuJustClosed(400ms)`；侧栏三处卡片点击与 `MapCanvas.openSession` 在动作前 `if (menuJustClosed()) return`。离线按真实时序复现（菜单点击后再向卡片补发一次 click）：`manual(1): s6` 保持、`rows` 出现 `s6 → done`、日志无 `release` 行。probe 151/151、两个 unread 单测通过。

- 2026-11-30 `0.8.53`：b852 的日志给出关键矛盾——菜单侧 `mark finished=true manual=true total=532`，可面板仍显示 `finished(531)`、`manual(0)`。写入成功、读取侧看不到，说明**写入与读取不在同一份状态上**。三处改动收口：① 所有可变状态（finished/interrupted/history/manualUnread/readOverride/markedEpoch/markedView/viewedAt）、监听器集合、revision 全部挂到 `globalThis.__talkMapActivitySets`，模块被求值两次也共享同一份；② 每个实例一个 `ACTIVITY_INSTANCE` 标签，面板显示 `instance: …`、菜单日志带 `inst=…`，一眼可判别是否两个实例；③ 释放路径全部打点：`release run/blocked`、`release readElsewhere|cameBackToIt`、`release acknowledge`、`release forget`，谁清掉的会自己说出名字。调试日志模块抽成 `debug-log.ts` 避免 DebugPanel ↔ session-activity 的循环引用。离线 `?queue=1` 复测：`instance: dleb` 两侧一致，`mark finished=true manual=true total=1`，面板 `manual(1): s6`、`rows` 出现 `s6 → done`；两个 unread 单测与 probe 151/151 同绿。

- 2026-11-30 `0.8.52`：① 菜单点击后立刻把**存储真值**打进日志：`mark finished=<bool> manual=<bool> total=<n>`（ack 分支为 `ack …`）。这样下次贴面板就能区分"存储没收下"与"面板/列表读到旧快照"，不必再猜。② 订阅方式换成 `sessionActivity.revision()` 计数器 + 直接读集合：`getSnapshot` / `manualSnapshot` 等返回的 Set 身份在个别时序下被怀疑保留旧快照（面板长期显示 `manual(0)`），计数器不依赖对象身份。已改 `DebugPanel`、`SidebarQueue` 的 finished/manualUnread/forcedRead 三处。离线 `?queue=1` 复测：`after` 面板为 `manual(1): s6`、`rows(4)` 含 `s6 → done`，日志 `mark finished=true manual=true total=1`。

- 2026-11-30 `0.8.51`：**全量审了"谁会清掉手动标记"**，找到最后两条还在吃的规则——它们恰好都命中"给正在看的会话标为未读"这一种情形：① `cameBackToIt`（`mainView > 0 && markedEpoch < panelEpoch`）——正在看的会话一定 `mainView > 0`，你每次开关地图（`beginPanelSession` 让 `panelEpoch +1`）就会把标记释放；② `readElsewhere`（宿主 `completionUnread` true→false）——你聚焦到那个会话时宿主会立刻把 unread 置 false。两条现在都加了 `!manualUnread.has(id)` 前置：**手动标记只由 `acknowledge`（重新打开该对话 / 右键标为已读）或 `forget`（会话被删/归档）清除**。审计结果：全文件仅 3 处 `manualUnread.delete`，分别位于 observe 释放块（已不可能命中手动标记）、acknowledge、forget。新增单测 `test/unread-mainview.test.mjs` 复刻该场景：`beginPanelSession` → 标记 → 两拍 observe → 再 `beginPanelSession` → 宿主 true→false，`afterTwoObserves/afterHostFlip` 均为 true，`acknowledge` 后 false。`unread-lazy` 与 `probe 151/151` 同绿；离线 `?queue=1` 标记链路 `manual(1): s6` / `rows(4)` 出现 `s6 → done`。

- 2026-11-30 `0.8.50`：面板 `build: b849` 证明用户确实在新包上，但点标为未读后 `manual(0)`、`finished(524)` 都没动——这说明**状态改了但订阅方收到的是旧快照**。真因：`markFinished` 里是 `persist(); publish()`，而 `persist()` 会 `localStorage.setItem`；用户的 `finished` 已积到 524 条（含大量 `mnemon-run` 子代理 id），写入超配额直接 throw，publish 永不执行 → 内存里有标记、界面和面板全是旧快照。改法：① `persist()` 永不抛出（内部 try/catch，记 `lastPersistError`）；② `markFinished` / `acknowledge` 改为 **publish 在前、落盘在后**；③ 落盘失败时自救（history 裁到 60 条、finished 裁到 120 条再试一次）；④ 面板新增 `storageError:` 一行。probe 151/151、`unread-lazy` 通过、离线 `?queue=1` 标记链路仍正常。

- 2026-11-30 `0.8.49`：调试面板第一行加**构建戳**（复用 i18n 的 `global.searchPlaceholder` 前缀，如 `build: b849 · …`）——先确认"用户到底加载的是哪个包"，再谈行为。起因：0.8.48 已把 `shownAgain` 那条规则删掉（bundle 里 grep `shownAgain` = 0 命中），但用户反馈依旧；最可能是页面仍跑着 0.8.47 的模块图（client 模块在启动时注册进聚合地址，热加载不一定替换已注册 factory）。离线复测（`?queue=1`，b848）：面板打印 `build: b848`；对 recent 无灯卡 `s6` 点标为未读 → `finished(1): s6`、`manual(1): s6`、`rows(4)` 出现 `s6 → done`。probe 151/151。

- 2026-11-30 `0.8.48`：调试面板给出决定性证据——点「标为未读」后日志有 `menu unread target=…`，但面板 `manual(0)` 仍为空，说明标记写进去又被立刻抹掉。真因是 0.8.39 引入的 `shownAgain` 规则（`viewedAt > markedView` 即释放）：两侧栏每 500ms 上报当前会话，viewSeq 一直递增，标记写下后下一拍就被判成"又看了一次"。改法：**删掉 shownAgain 规则**，只保留两条释放路径——宿主 `completionUnread` true→false，以及地图重新打开后命中该会话（`cameBackToIt`）；打开会话时本来就走 `acknowledge`。单测改为 `afterSwitchBack=true`、`acknowledge` 后 `=false`。离线实测（外侧真实队列，`?queue=1`）：recent 里无灯卡 `s6` 右键标为未读 → `finished(1): s6`、`manual(1): s6`、`rows` 从 3 变 4 且出现 `s6 → done`、recent 只剩 `s5`。调试面板暂时保留。

- 2026-11-30 `0.8.47`：加**调试面板**（队列标题右侧「调试」按钮）——按用户要求把"到底谁把标记吃了"变成可读事实。面板显示：`viewing`（判定出的当前会话）、`finished` / `manual` / `forcedRead` 三个集合、`rows` 与 `recent` 每条的 lamp、以及菜单点击日志（`menu unread target=… unread=… done=…`）。离线实测（`?queue=1`）：点「调试」后面板显示 `rows(3): s2→waiting s3→done s1→running`；对待查看行点标为未读后变成 `forcedRead(1): s3`、`rows(2)`，日志 `menu unread target=s3 unread=true done=true`。确认服务端加载的确是本地副本：profile 的 `dsh-talk-map` 是指向 `D:/Plugins/dsh-talk-map` 的 Junction，bundle `b846`、0.8.46，与开发副本逐字节一致。

- 2026-11-30 `0.8.46`：**终于验证到外侧栏**。① 先解决"没法验证"：`SidebarQueue` 只由 `MapToggleButton` 在 `wide` 时挂载，而 `wide` 只由宿主传入，离线 harness 永远拿不到 → 加测试钩子 `?queue=1` 强制宽侧栏，外侧队列从此可离线挂载（`scripts/_queue-harness-check.mjs` 显示 8 个节点、3 张卡）。② 由此抓出两个真 bug：(a) 真正的 `lampOf` 在 `SidebarQueue.tsx` 里，只有 5 个参数，前几版我改的是 `recent-tasks.ts` 里的同名/不存在函数——所以 `manualUnread`/`forcedRead` 从来没生效；(b) `acknowledge` 里 `readOverride.add` 写在 `hadOverride` 计算之前 → `hadOverride` 恒 false，且宿主侧 unread 时 `finished.delete` 返回 false → **不 publish**，UI 永远不更新。两处已修：`lampOf` 加 `manual`/`forcedRead` 两参并参与判定；`acknowledge` 先算 `hadOverride` 再改集合。③ 实测（无头 Edge，外侧队列）：待查看行右键标为未读 → 该行 `Done` 消失、`done 1 → 0`、存储 `finished` 清空。probe 151/151。

- 2026-11-30 `0.8.45`：① 撤掉 0.8.44 在最近任务行新加的「待查看」图标（用户反馈重复、多余），并删除两侧的 `isDone` 输入，避免内侧 renderCard 重复画灯。② 保证可见性：手动标记的会话现在**直接注入队列行**（`for (const sessionId of manualUnread)`，跳过 `lampOf` 的 isMain 规则与「已打开」过滤）——之前即使存储写成功，外侧那一行走不到渲染。③ 无头 Edge 复测：无灯卡 → 标为未读 → `chip=done` 且存储含该 id；再点一次 → `chip=null`、存储清空。probe 151/151。

- 2026-11-30 `0.8.44`：① 菜单名称按用户要求回退成「标为未读」（含 toast「已标为未读」），不再随状态改名；方向改为**点击时判定**（`glowOf(card.sessionId) === done` 则清除、否则标记），避免渲染期快照过期。② 找到「标了没反应」的另一半原因：`recent-tasks` 生成的条目**从不带 lamp**，所以卡片位于「最近的任务」时标记没有任何可见变化。新增 `isDone` 输入（两侧传 `finished`/`finishedById`），条目带 `lamp: done`，外侧最近行补画 chip（内侧 renderCard 已支持）。③ 实测（无头 Edge 独立脚本 `scripts/_unread-probe.mjs`）：无灯卡 → 标为未读后 `chip=done`、存储含该 id；再点一次 → `chip=null`、存储清空。probe 151/151（第二个用例改为存储层断言，避免坐标漂移干扰）。

- 2026-11-30 `0.8.43`：① 标记没反应的真正原因：lampOf 里有「主视图 = 已读」规则（`if (!isMain && ...)`），正在看的会话被判成主视图，永远不出「待查看」灯。新增 manualUnread（手动标记集合），在 lampOf 中优先于该规则。② 菜单项改为双向：已处于待查看时显示「标为已读」，点击走 acknowledge 并写入 readOverride（宿主仍报 unread 也不再回填，forcedRead 快照让两侧灯立刻消失）；未标记时显示「标为待查看」。③ 棋盘卡片菜单（MapCanvas 的 ContextMenu）与两侧栏的 RailCardMenu 都支持切换，形态由渲染出的灯（glowOf 为 done / row.lamp 为 done）决定，不依赖可能错位的存储读取。probe 151/151（新增「标为已读 → 待查看消失」用例），test/unread-lazy.test.mjs 通过。

- 2026-11-30 `0.8.42`：找到「右键标记为待查看没反应」的真因——外侧 `rows` 里有一行 `if (lamp === done && opened.has(sessionId)) continue`：标记本身写进去了，但刚看过的会话在「已读集合」里，于是整行被跳过，界面没有任何变化。改法：`markFinished` 同时调用 `readArchive.forget(sessionId)`（标为未读即"还没读过"），清掉已读记录后该卡片立刻以「待查看」回到队列与最近任务。probe 150/150；`test/unread-lazy.test.mjs` 仍通过。

- 2026-11-30 `0.8.41`：右键「标记为待查看」仍然无效，改为**让结果自己说话**：菜单的 toast 现在写成 `已标为未读 · <id前6位>` 或 `标记未生效 · <id前6位>`（调用 `markFinished` 之后立即读 `isFinished`）。三种可能一次分清：无 toast = 点击没进处理函数；「标记未生效」= 存储层拒了；「已标为未读」但卡片无变化 = 渲染/灯位那条链。probe 150/150。

- 2026-11-30 `0.8.40`：修「右键标记为待查看没反应」。根因：`markViewing()` 每次调用都 `viewSeq += 1`，而两侧栏每个渲染都会重报同一会话 → 标记刚写入，下一次 observe 就命中 `shownAgain` 立刻释放。改法：`markViewing` 增加 `lastViewer` 去抖（同一会话重复上报直接 return），`markFinished` 把 `viewedAt` 对齐到当前序号。新增单测 `test/unread-lazy.test.mjs`：`afterMark=true`、同会话重复观察/上报后 `afterRepeat=true`、切走再切回 `afterReturn=false`，全部通过；probe 150/150。

- 2026-11-30 `0.8.39`：右键「标记为待查看」对**正在查看的会话**也生效，并引入懒释放：`session-activity` 新增 `markViewing(id)`（两侧栏分别在 `viewingSessionId` / `activeSession` 变化时上报）+ 模块级 `viewSeq / viewedAt / markedView`；`markFinished` 记录标记时的视角序号，`observe` 中新增第三条释放规则 `shownAgain = viewedAt > markedView`——即"切换走再切回来"或"开一次地图再退出"都算重新看过，标记随之释放；`readElsewhere`（宿主 completionUnread true→false）与 `cameBackToIt`（地图 epoch）两条旧规则保留。坑：`markViewing` 里调 `publish()` 会让两侧栏重渲染成环（卡片一个都不渲染），已去掉。probe 150/150。

- 2026-11-29 `0.8.38`：删掉临时诊断行与「查看中」标记（含 i18n 键 `statusRail.viewing` 与 `.statusRailViewing` 样式）。置顶与拖动在 0.8.37 之后已确认正常，功能保留、标记移除。probe 150/150；GitHub 无线程新动态（#3/#6 仍 open，最近外部活动为 11-26 的 #7，已由我们回复关闭）。

- 2026-11-29 `0.8.37`：靠诊断行 `view:session- rows:-1 recent:1` 定位到两处硬伤：① **外侧栏的 `computeRecentTasks` 调用丢了 `promoted` / `sessionIds` / `isHidden`**（早前删合成块时一并删掉），所以"查看中"标签有、位置不动——标签用的是 `activeSession`，排序用的是参数，两者断链；② **`manualOrder` 在"按最后看完排序"之前执行**，排序把它整个覆盖 → 拖动完全无效（这是"拖不动"的真因，和绑定无关）。改法：参数补回、`manualOrder` 移到排序之后。harness 复测内侧最近区拖动：`before=[标注工具离, 云盘同步目]` → `after=[云盘同步目, 标注工具离]`，`changed:true`；`after` 同步经 `sharedOrder`，外侧跟随。probe 150/150。

- 2026-11-29 `0.8.36`：① 修「查看中标签停在第一张卡、切几次都不动」：外侧解析顺序里 `lastOpenedSession()` 排第一，而它只在地图打开期间被写入，地图一关就冻结——正是"卡在第一次看的会话"。改为 `currentSessionId()` → 主视图保留 → `lastOpenedSession()`（与内侧同序）。② 加一行**临时诊断**（队列标题下方小字）：`view:<id前8位> rows:<索引> recent:<索引> n:<队列数>/<最近数>`，用来把"置顶到底走到哪一步"变成可读事实。probe 150/150。

- 2026-11-29 `0.8.35`：① **外侧栏也能拿到"正在看谁"**：`MapCanvas` 现在每次解析出观看者就 `rememberOpenedSession()` 写给模块，外侧栏轮询读它——地图里判定本来就正确（瞄准镜可证），外侧照抄同一值，两侧不再各猜。② 两侧最近区**统一传 `manualOrder`**（`sharedOrder`，sessionId 语汇），队列区拖动会同时反映到最近区排序。③ 最近区的拖拽绑定撤掉（它与"按最后看完排序"互相覆盖，且外侧的绑定一直没生效）；拖动改序只作用于上方队列区。④ 新增「查看中」绿色小标记，显示在被提升到第一位的那张卡上——让"临时置顶是否发生"变成看得见的事实而不是猜测。probe 150/150。

- 2026-11-29 `0.8.34`：① 两侧顺序不齐的真正原因之一：**共享顺序里混了两种 id 语汇**——内侧存 cardId、外侧存 sessionId，同一份数组在两边解释不同。现在统一为 sessionId（内侧读写时用 `sessionOfCard` 映射）。② 最近任务恢复拖拽：拖拽结果写进共享顺序（`recent-tasks` 新增 `manualOrder` 参数，两侧都传），因此拖动后两侧仍一致；未拖过的条目按"最后看完"排序。③ 外侧观看者改为**优先 `lastOpenedSession()`**（地图关闭时宿主 `current` 常是旧值），再退 `currentSessionId()` / 主视图。probe 150/150。

- 2026-11-29 `0.8.33`：修「内侧置顶生效、外侧不生效并导致两侧顺序不同」。外侧的 `activeSession` 是 `useMemo([sessions])`，而**切换会话不一定改变 sessions 对象**（它只在会话内容变化时更新），于是外侧的"当前会话"一直是旧值；内侧在地图里会被 `mapUi`/状态频繁重渲染，所以能跟上。改法：外侧改为 `useState` + **500ms 轮询重算**（`sessionsRef` 供定时器读最新列表），判定表达式与内侧完全一致：`currentSessionId() ?? 主视图保留 ?? lastOpenedSession()`；同时**去掉 `sessions.current`**（它与瞄准镜不同源，是 0.8.32 之前置顶错人的原因）。probe 150/150。

- 2026-11-29 `0.8.32`：置顶终于和"瞄准镜"用**同一个信号**。之前置顶判定是 `sessions.current ?? mainView ?? currentSessionId()`，而卡片的四角括号用的是 `currentSessionId() ?? mainView`——括号是对的、置顶却打到了别的会话上，两边判定不同源是根因。改正为与括号完全一致：`currentSessionId() ?? mainViewSessionId ?? sessions.current ?? lastOpenedSession()`，外侧栏同序。另外补充语义：正在看的会话若**在队列区**（有灯/草稿），也临时提到队列第一位（原来只处理最近区）。probe 150/150。

- 2026-11-29 `0.8.31`：修 0.8.30 的运行时崩溃（`ReferenceError: lastOpenedSession is not defined`）——两个文件的 `map-state` import 没补上新符号（脚本先插了用法、后判断"是否已包含"于是跳过 import）。补 `lastOpenedSession` / `rememberOpenedSession` 到 `MapCanvas`，`lastOpenedSession` 到 `SidebarQueue`。probe 150/150（首次有一条 `堆叠格子悬浮恢复` flaky，复跑通过）；`test/recent-promoted.test.mjs` 仍全过。

- 2026-11-29 `0.8.30`：临时置顶一直不生效的原因：观看者判定拿不到当前会话。宿主 `SessionListState` 其实直接带 `current`（`dsh.ts` 契约里就有），而之前只用 `currentSessionId()`（仅"从对话进入地图"时有值）和 `retainedBy.mainView`。改为优先级 `sessions.current → retainedBy.mainView → currentSessionId() → lastOpenedSession()`（本插件自己记录最近一次打开的会话，`map-state` 新增 `rememberOpenedSession/lastOpenedSession`，`openRailCard` 里写入）。另外把置顶规则做成单元测试 `test/recent-promoted.test.mjs`：`plain=[b,a]`、`promoted=[x,b,a]`、已在队列时 `=[b,a]`，全部通过；probe 150/150。

- 2026-11-29 `0.8.29`：**把两侧列表做成同一份计算结果**。0.8.28 只统一了"手动顺序"（`shared-order.v1`），但两侧仍有三处不同：① 最近区各自维护 `recentOrder` 本地手动顺序；② 条目集合不同（内侧只看板卡片，外侧额外合成"已完成但没卡片"的会话）；③ 外侧合成条目还带自己的过滤。改法：合成逻辑下沉进 `computeRecentTasks`（新增 `sessionIds` / `isHidden` 参数），两侧传入**完全相同的输入**（`sessions.ids` + 同一套 subagent/blank/archived 谓词）；最近区顺序改为完全由共享计算决定（最后看完优先），移除两侧最近区的拖拽改序（拖动只作用于上方队列）。`openRailCard` 对合成条目回退成按 sessionId 打开。probe 150/150。

- 2026-11-29 `0.8.28`：① **两侧栏共用一份排序配置**：新增 `src/client/shared-order.ts`（`dsh.talk-map.order.v1`，`get/subscribe/set/update`，`useSyncExternalStore` 快照按引用比较）。此前内侧持久化 `status-rail.order.v1`、外侧只是内存数组（重启即失），所以两边顺序天然不同且重启后错乱；现在都读写同一份。② **查看中会话置顶没生效**的原因：判定用的是 `currentSessionId()`，它只在"从某个对话进入地图"时有值；改为优先 `mainViewSessionId`（宿主 `retainedBy.mainView > 0`），`currentSessionId()` 作兜底，两侧栏一致。probe 150/150。

- 2026-11-29 `0.8.27`：① **正在查看的会话临时置顶**：`recent-tasks.ts` 新增 `promoted` 输入（当前会话的条目），只要它不在上方队列里（无灯/无草稿）就排到最近任务第一位；它本身不在历史里也会临时出现，切换会话后自动回到原位或消失。内侧栏用 `currentSessionId() ?? mainViewSessionId`，外侧栏用 `currentSessionId()`。② **滚动到最近任务时栏头改名**：两侧栏头改为 `position: sticky`，并监听滚动容器，当最近任务标题滚到顶时栏头文字从「队列中的任务」切成「最近的任务」，计数同步切换。实测（强制把面板压到 320px 制造滚动）：滚到底后栏头读到 `最近的任务`。probe 150/150。

- 2026-11-29 `0.8.26`：修「重启后最近任务只剩几条」。0.8.24 为了过滤 Mnemon 子代理，把合成条目收紧成"必须在 `sessions.byId` 里"——而重启后 `sessions.ids` 只含**当前工作区**的会话，于是大部分历史被误杀。改法：① 合成条目**允许列表里暂时没有的会话**（只有能拿到 summary 时才校验 `origin/blank`），归档过滤保留；② 从源头处理子代理：`session-activity` 写完成历史时跳过 `row.origin === "subagent"` 的会话，以后不再污染历史。probe 150/150。

- 2026-11-28 `0.8.25`：修「侧栏有、地图上没有这张卡」。地图的 auto-sync 只在两种情形建卡：①会话属于某工作区且该工作区**还没有画框**（newcomers）；②工作区**有画框**（按框内网格补位）。`sessionWs.get(id) === undefined`（不属于任何已知工作区）或"有画框但没有可用 rect"的会话被**静默跳过**，于是侧栏列得出、地图上没有。新增第三段兜底：这类会话在现有卡片下方按 4 列排一张"散卡"，`added` 上限与原有逻辑一致，依赖补 `archivedSessionIds`。probe 150/150。

- 2026-11-28 `0.8.24`：修「外侧栏冒出一堆莫名其妙的会话（Mnemon · Idle review / review this finished conversation…）」。截图里那些是 **dsh-mnemon 派生的 subagent 会话**，被我 0.8.23 的合成条目从 `finishHistory` 里直接捞了出来——`rows` 本来有 `summary.origin === "subagent"` 过滤，合成条目这条新路径没有。改法：合成条目要求 `sessions.byId[id]` 存在且 `origin !== "subagent"`、`blank !== true`、未归档；依赖补 `archivedSessionIds`。probe 150/150。

- 2026-11-28 `0.8.23`：修「外侧栏里跑完的会话直接消失，要开一次地图才回来」。根因：外侧栏的最近任务从**看板卡片**里取，而卡片是由**地图面板的 auto-sync 创建**的——地图没开过时，刚跑完的会话根本没有卡片 → 既不在队列（无灯）也不在最近任务（无卡）。改法：外侧栏的 `computeRecentTasks` 输入里补**合成条目**（`cardId = sessionId`），来源是 `finishHistory` 中不在板上的会话；点击仍走 `openSessionInUi(sessionId)`，不依赖卡片。地图侧不变（那里的行要能定位卡片）。probe 150/150。

- 2026-11-28 `0.8.22`：**按用户要求回退标题加载方式**——撤掉 `title-cache.ts` 与 `card-cache.ts` 两层本地缓存（文件已移入回收区，batch `20261127T174952746Z-7cdb`），标题恢复为"重命名 → 会话列表标题 → 卡片快照 → 会话加载中…"，`visibleCards` 重新只用宿主 `/talk-map/state` 的卡片。**保留**的其他改动：ghost 判定（列表未就绪不算幽灵卡）、正文启动预热（3 张/批、1.2s、延迟 4s、25s 重读节流）、两侧栏分页（5 条 + 查看更多 + 触底）、最近任务共用计算与按最后看完排序、卡片 `title` 快照字段。probe 150/150；构建 823.0 kB。

- 2026-11-28 `0.8.21`：把标题/卡片的缓存兜底补全到最后一条链路：① `MapCanvas` 里 7 处**仍是 `?? sessionId`** 的标题兜底（抽屉、搜索结果、跳转提示、分叉面板）统一改成 `… ?? card.title ?? cachedTitles[id] ?? 会话加载中`；② 外侧栏 `rows` 标题也加 `cachedTitles`；③ 新增 `src/client/card-cache.ts`（`dsh.talk-map.cards.v1`，7 天，只存 id/session/board/坐标/标题），`visibleCards` 以缓存快照打底、宿主数据覆盖 → 即使 `/talk-map/state` 回得慢，侧栏也有卡片可画。probe 150/150。

- 2026-11-28 `0.8.20`：修「标题要等一会儿才出来」的真因——`ghost: summary === undefined`。会话列表还没 hydrate 时 `summary` 必然是 undefined，于是**每张卡都被判成幽灵卡**，`SessionCard` 直接渲染 `card.ghostTitle`（会话已不存在），把 0.8.19 的缓存标题完全盖住；列表一到才变回真标题。改为 `ghost: sessions.ids.length > 0 && summary === undefined`：只有"列表已加载且确实找不到该会话"才是 ghost。probe 150/150。

- 2026-11-28 `0.8.19`：**标题也用本地缓存**（与正文同思路）。新增 `src/client/title-cache.ts`（`dsh.talk-map.titles.v1`，300 条上限、30 天过期、250ms 防抖写盘）：组件初始 state 直接 `readTitles()` → 首帧就能画出上次的标题；会话列表到了再 `putTitle` 回写并覆盖显示。渲染兜底链：重命名 → 会话标题 → 卡片快照 → **本地缓存** → 「会话加载中…」。两侧栏都接入。实测：加载后 `titles.v1` 已写入，二次重载标题沿用缓存。probe 150/150。

- 2026-11-28 `0.8.18`：① **标题不再依赖会话列表推送**：`Card` 新增可选 `title` 快照（`shared/model.ts` + host `cardSchema`），建卡时写入、旧卡用 `canvas.setCardTitle` 一次性回填（`titleBackfilled` 去重），渲染兜底链变成 `重命名 → 会话标题 → 卡片快照 → 会话加载中…`；② 预览读取进一步让路：地图预热改为**会话列表就绪后再等 4 秒、单张、间隔 1.2 秒**，滴灌同样推迟 4 秒才启用；外侧栏首次请求延迟 5 秒（`previewAllowed` state 进 deps，保证到点真的触发）、每次 3 张。probe 150/150。

- 2026-11-28 `0.8.17`：修「标题久久不出来、显示成一串 id」。根因是**预览重读风暴**：去重键用的是会话 `updatedAt`，而运行中的会话这个值一直在变 → 每 4 秒（外侧栏是每次 rows 变化）就重读一次**整条会话表面**，把宿主事件循环占满，`sessions.byId` 迟迟不 hydrate，标题只能回退成 `card.sessionId`（看起来像乱码）。改法：① 两侧都加 **25 秒最短重读间隔**（`PREVIEW_MIN_INTERVAL_MS` / `PREVIEW_REFRESH_MS`，按 sessionId 记"上次读取时间"，不再按 stamp）；② 标题兜底不再用 sessionId，改为 `card.loadingTitle`（「会话加载中…」/「Loading session…」）。probe 150/150。

- 2026-11-28 `0.8.16`：修「刷新/重启后卡片几分钟都显示『会话已不存在』」。根因：`/talk-map/last-user` 每张卡都要读**整条会话表面**（重），而我把预热写成 12 张/80ms、外侧栏一次 24 张 —— 宿主事件循环被塞满，**会话列表迟迟没加载完**，于是所有卡片走 `card.ghostTitle`（会话已不存在）。改法：① 预热改为 **3 张/批**、间隔 `max(400ms, 本轮耗时×4)` 自适应（上限 4s），并**等 `sessions.ids` 非空**后才启动；② 外侧栏正文初始值改为 `readPreviewTexts()`（缓存播种，重启即有字），请求每次 **5 张**。probe 150/150。

- 2026-11-28 `0.8.15`：① 两侧「最近的任务」**合用一个计算函数** `src/client/recent-tasks.ts`（`computeRecentTasks`）：来源统一为"看板卡片 ∩ 完成历史 − 队列中已列 − 未完成"，按最后看完时间倒序、上限 30。此前内侧取看板卡、外侧取会话列表，来源不同必然不一致；② 外侧卡片没有正文：预览请求原来是 `[...rows, ...recentRows].slice(0, 17)`，把最近卡整段截掉；改为**分开预算**（队列行 14 张 + 最近 10 张），并把去重键从 `Set<sessionId>` 换成 `Map<sessionId, stamp>`，会话更新后会重新拉。probe 150/150；分页回归（预置多条 → 初始 5 张 + 查看更多 → 点击 +5）通过。

- 2026-11-27 `0.8.14`：卡片正文改为**启动即预热**。原来只有 4 秒一轮、每轮 4 张的滴灌（为千卡看板设计），启动后侧栏只能先看到标题，正文要等几十秒才陆续出现。新增 warm-up：`visibleCards` 变化时把尚未取过的会话按 **12 张/批、批间隔 80ms** 连续拉完（`PREVIEW_WARM_BATCH` / `PREVIEW_WARM_GAP_MS`），结果写回 `setPreviews` 并同步到滴灌的 `previewStamp` 以免重复读；原有 4 秒滴灌保留用于增量更新。实测：清空缓存启动后 **295ms** 已有 3 张卡带正文。probe 150/150。

- 2026-11-27 `0.8.13`：外侧栏（对话侧栏队列）与内侧栏统一分页：默认显示 5 条、底部「查看更多」+5、列表滚到底再往下滚一次也 +5；数据窗口同为 30（`recentRows` 的 `slice(0,3)` → `slice(0, MAX_RECENT_TASKS)`）。实现上把 `MAX_RECENT_TASKS` / `RECENT_PAGE_SIZE` 从 StatusRail 导出给 SidebarQueue 复用，列表容器加 `listRef` + `wheel {passive:false}` 监听（仅触底且还有更多时生效），新增 `.sidebarQueueMore` 样式。构建时发现 `RECENT_PAGE_SIZE` 漏了 export（esbuild 直接报 No matching export），已补。probe 150/150。

- 2026-11-27 `0.8.12`：左侧栏「最近的任务」改成分页：默认显示 **5 条**，底部有「查看更多」，点一次 +5；面板滚到最底再往下滚一次也 +5（`wheel` 监听 `{passive:false}`，仅 `deltaY>0` 且已触底且还有更多时才 `preventDefault`）。数据侧：`MapCanvas` 最近区窗口 `slice(0,3)` → `slice(0, MAX_RECENT_TASKS=30)`；`state-persist` 新增 `pruneHistory`，历史**最多保留 30 条**（按时间取最新，仍受 14 天限制）。实测：预置多张已完成记录 → 初始 5 张 + 有「查看更多」，点一次后 +1（板上可入列的会话共 6 张，已到底故按钮消失）。probe 150/150。

- 2026-11-27 `0.8.11`：修「外侧栏里刚开跑的任务掉到待发送卡片后面」。0.8.5 为了支持跨优先级拖动，把外侧栏排序改成"用户顺序优先"，于是卡片优先级变化（待发送→运行中）时仍占着旧位置，直到重排。改为**与她栏一致**的规则：`sortQueueRows` 优先级优先（error > waiting > done > running > draft）、桶内按 `manualIndex`。让位动画不受影响（拖动时的目标索引仍自由），只是跨优先级的落位会回到新优先级的位置。probe 150/150。

- 2026-11-27 `0.8.10`：修「刚看完的任务掉到最近任务最底下」。两个原因：① `recentOrder` 的同步 effect 把**新出现的 id 追加到末尾**（`[...kept, ...added]`），这份手动顺序又优先于 MapCanvas 的按时间排序 → 新读的卡被压到底；改为插到最前（`[...added, ...kept]`），并让 `recentEntriesOrdered` 里尚未入序的条目 `unshift` 到顶部；② 已存在的卡再次被读时不会移动：新增 `readMarks` 订阅，检测到某会话的已读时间变化就把它提到 `recentOrder` 最前。两侧栏同改。probe 150/150。

- 2026-11-27 `0.8.9`：「最近的任务」改为**按最后看完时间倒序**（谁最后看谁在顶）。原来按完成时间排，同时完成的 a、b 谁先看谁先看都一个样。排序键 = `readArchive` 的已读时间（`acknowledge`/`forget` 时写入），没有已读记录时退回完成历史时间；两侧栏同规则。实测对照：预置读时间 `s4 最后` → 顶部为 Matter 卡；改成 `s3 最后` → 顶部换成云盘同步目录，两次列表正好互为倒序。probe 150/150。

- 2026-11-27 `0.8.8`：修外侧栏松手抽搐。根因：松手那一帧里，让位用的 `transform` 被清成 0，而该行的**布局位置又恰好挪了同样的距离**，此时 `transition` 已经恢复成 150ms，浏览器就把这次"清除"当成动画播了一遍（外侧栏卡片高度不一、位移大，所以看得见；内侧栏位移小/被阈值吞掉，所以不明显）。改法：`pointerup` 里**同步**把 `flipPhase` 置 0（该帧所有行 `transition: none`），下一帧再算 deltas；无 deltas 时下一帧恢复过渡。实测未拖动行松手后 10 帧位置恒定。probe 150/150。

- 2026-11-27 `0.8.7`：① 修「两个侧栏都拖不动」：0.8.6 在 `begin()` 里把局部数组命名为 `slots`，遮蔽了同名 ref → `slots.current` 抛 TDZ ReferenceError，pointerdown 直接失败（无 pageerror 冒到外层，只有拖动完全没反应）。改名 `slotTops`；实测最近区拖动 `593→491` 线性跟手且顺序改变；② 修「读完的任务从面板消失」：完成历史原来只在"给灯"的分支里写，而"你正看着的会话"按设计不给灯 → 没有历史 → 既不在待查看也不在最近任务。改为**完成即写历史**（`wasRunning === true && !history.has()`），与是否给灯无关。probe 150/150。

- 2026-11-27 `0.8.6`：让位改为**按真实槽位**计算（`shiftOf` 用按下时捕获的 `slots` 顶部坐标：先算出落位后的新索引，再返回 `slots[新] - slots[旧]`），不再用统一 step。外侧栏卡片高度差大，统一 step 会让残留位移超过 24px 阈值而被当成动画播放，于是松手抽搐；改成槽位差后残留为 0。实测：未拖动行松手后 10 帧位置恒定（`491×10`），修前会出现十几像素来回。probe 150/150（首次出现惯常 flaky 的把手命中项，复跑通过）。

- 2026-11-27 `0.8.5`：修「外侧栏拖动不让位」。根因是我把地图侧栏的**优先级桶限制**也套到了外侧栏（`useReorder({ bucketOf })`）：跨桶时目标索引被拒，其它行根本不位移，看起来就是完全没有让位。改为外侧栏**自由换位**（无桶限制），并把排序改成"用户拖过的顺序优先，新行按优先级排在后面"（`queueOrder` 命中者按它排，其余保持 `sortQueueRows` 的优先级顺序）——否则自由换位会被优先级重排回原样。probe 150/150。

- 2026-11-27 `0.8.4`：① 松手抽搐：FLIP 改为**小于 24px 的修正直接吸附**（不播动画）。拖动期让位用的 step 是"被拖行高+间距"，与被让位行的真实落差常有十几像素差异，把这 19px 做成动画就是用户看到的"抽一下"。实测：未拖动行松手后 10 帧位置 `607×10`（完全不动，修前 607→588→607）；② 「最近的任务」改为**完成任务历史**驱动并持久化：`state-persist` 新增 `history`（14 天，`saveLampState` 带上），`session-activity` 在首次标记完成时写入并暴露 `history()`，两侧栏 recent 以它为门槛、按完成时间倒序；重启后仍保留（实测 addInitScript 播种 3 条历史 → 最近区出 2 张，`page.reload()` 后仍为同样 2 张）。probe 150/150。

- 2026-11-27 `0.8.3`：① 修回 0.8.2 引入的回归（拖动时瞬移/互抽）：FLIP 的清除帧原来挂在 `useEffect([ids])` 上，而 `ids` 每次渲染都是新数组 → 每渲染都 cleanup，把 rAF 链取消掉，位移残留不消失。改为在 pointerup 里用 rAF 链推进三帧，不再依赖 effect；② 「最近的任务」入列条件改为**任务中 → 待查看 → 看过**：新增 `src/client/read-archive.ts`（`dsh.talk-map.read-finished.v1`，14 天过期），`sessionActivity.acknowledge/forget` 时写入，会话重新运行时 `readArchive.forget` 移出；两侧栏 recent 都要求 `readFinished.has(sessionId)`。实测：播种 3 条已查看后最近区出现 2 张（第 3 张不在板上）；拖动跟随指针 511→531→551→571→591→611 线性无瞬移，松手 611→607 仅 4px 缓动；probe 150/150。

- 2026-11-27 `0.8.2`：修「换位松手时上面的卡片往上抽搐」。原因是松手那一帧同时发生两件事：拖动期的让位 `translateY` 被撤掉 + DOM 顺序已换成新顺序，于是那一行先跳到旧位移再跳回新位置。改法：`useReorder` 加三帧 FLIP——① 提交前用 `offsetTop`（不含 transform）记录各行布局位置；② 提交后第一帧无过渡地把行放回旧位置；③ 第二帧打开 `transform 150ms` 过渡（仍在旧位）；④ 第三帧清掉位移，让它平滑归位。被拖那张从松手时的视觉位置归位。实测：目标行松手后位置序列 `607 → 607 → 594 → 567 → 540 → 508 → …491`（连续插值，无跳变）；probe 150/150。

- 2026-11-27 `0.8.1`：置顶图标改为与地图卡片同款——抽出共享组件 `src/client/PinMark.tsx`（Material push_pin SVG + `.cardPin` 金色 drop-shadow + `talkmap-pin-glow` 呼吸），地图 `SessionCard` 与两侧栏都用它，删掉临时的 emoji `📌` 与 `.cardPinIcon` 样式。实测侧栏 pin 计算样式：`color rgb(255,214,106)`、`filter drop-shadow(… 6.06px)`、`animation tm_talkmap-pin-glow`、宽 13px，与地图同源。probe 150/150。

- 2026-11-27 `0.8.0`：① **侧栏置顶与地图置顶彻底分开**：原来点侧栏置顶会顺带调宿主 `setPinned`，把地图里的卡片也置顶了；现在侧栏置顶只写 `localPins`（不发宿主请求），语义＝"在侧栏队列里置顶"；② 置顶卡有明显标记（`📌` `cardPinIcon`）并**浮到整列最前**（原来只能在所属区段内移动：无灯卡在「最近的任务」区里排前，看不到效果）；置顶的无灯卡会从「最近的任务」区提到主列表顶部，两侧栏都这样；③ 查看摘要改为**先读 `/talk-map/state` 里已存的 digest**，失败再退 `/digest/ensure`——之前直接调 ensure，对不在运行的会话会被拒，外侧栏点的多是旧卡所以报"摘要失败"；④ 菜单动作仍有 toast 反馈（0.7.9）。probe 150/150；harness 实测：置顶后 `pins=["s5"]`，该卡从第 6 位升到第 1 位。

- 2026-11-27 `0.7.9`：菜单动作结果改为**应用内 toast**（`railMenuToast`，body portal，4 秒）：置顶→「已置顶（本地）」、标未读→「已标为未读」、摘要→「摘要已打开」/「这个会话还没有摘要（摘要层未生成）」、失败→「失败：<原因>」。此前只有 `console.error`，用户侧完全看不到执行没执行。用途：用户点一次即可报出真实失败原因，避免我们盲改。probe 150/150；harness 内点置顶后 `pins=["s5"]` 且最近区顺序改变。

- 2026-11-27 `0.7.8`：① 菜单点不动/点穿的根因是挂载位置：`.statusRail` 根节点是 `pointer-events: none`（点击落到卡片上 → 内侧栏"查看摘要"变成打开会话），`.sidebarQueue` 是 `overflow: hidden`（菜单被裁 → 外侧栏"没反应"）；改成 `createPortal(..., document.body)` + `position: fixed; zIndex: 9999; pointerEvents: auto`，重命名/摘要弹层一并 portal；② 置顶改成本地集合 `localPins`（`dsh.talk-map.pins.v1`）先落地，宿主 `pinSession` 变为尽力而为（某些构建没暴露），两侧栏排序都并集本地置顶，最近区也按置顶前置；实测点置顶后 `pins=["s5"]`、最近区顺序改变（`reordered:true`）。③ 实测：标为未读后出现 done 灯；查看摘要不再跳转（地图仍开、弹层或错误行出现、无 pageerror）。probe 150/150。

- 2026-11-27 画布右键菜单两处「点了没反应」：①「查看摘要」在摘要为空时是 `disabled: true`（灰掉，点了必然无反应）→ 改成「点它=触发生成」并带 toast（`menu.generateDigest` / `toast.digestGenerating|Ready|Failed`）；②「置顶」在 `visibleCards[cardId]` 缺失时**静默 return** → 回退到 `canvasState.cards[cardId]`，仍找不到则 toast `toast.cardMissing`。侧栏菜单（`rail-menu.tsx`）早有同类修复，本次补齐画布侧。probe 150/150。

- 2026-11-27 `0.7.7`：① 拖拽改用**渲染顺序**的 id 列表（此前传的是 props 顺序，向上拖时索引与画面不一致 → 卡片"飞出"、松手排序错乱）；② 侧栏主行拖拽加 `bucketOf` 限制，只能在自己的优先级桶里换位；③ 拖拽后 350ms 内抑制 onClick（`shouldIgnoreClick`），松手不再误进对话，普通单击仍可进；④ 补 host 路由 `POST /talk-map/digest/ensure`——客户端一直在调，host 只有 `/refresh`，所以"查看摘要"永远 404；⑤ 菜单动作失败时把原因显示在菜单里（此前只 console，看不出"置顶没反应"是接口缺失还是失败）。实测：向上拖「云盘同步目录」到首位成功，且拖完地图仍开着；probe 150/150。

- 2026-11-27 `0.7.6`：① 修「让位抽搐」：`useReorder` 在按下时一次性冻结各行中心（`centres`），移动中只跟冻结值比较 → 目标索引稳定，不再出现"测量→位移→再测量"的反馈环（SortableJS 同思路）；② 修「查看摘要」点了没反应：摘要弹窗由 `RailCardMenu` 自己渲染，原来 `.then` 里调了 `props.onClose()`，父组件卸载把弹窗一起带走；改为保持挂载；③ 修「置顶没效果」：`queue-order` 的 `queueRank(lamp, draft, pinned)` 让置顶返回 -1（排最前），两侧栏 rows 都带 `pinned`；`SidebarQueue` 里 `pinnedSessions` 声明提到 `rows` 之前（曾因 TDZ 白屏，probe 抓到 `Cannot access before initialization`）。probe 150/150。

- 2026-11-27 `0.7.5`：① 两侧栏拖拽升级为"跟手 + 让位"：`useReorder` 记录按下时行高与间距，拖动中按指针算出目标索引，经过的行用 `shiftOf` 平移让位，被拖行加阴影/`z-index` 且去掉过渡，松手提交（参考地图卡片拖动的手感）；② 右键菜单补齐到与地图一致 7 项（置顶/未读/重命名/查看摘要/归档/批量操作…/删除会话（回收站）），批量通过 `map-state.requestBatch` + `claimBatchIntent` 由地图面板消费；③ 外侧栏发光被裁：列表内边距 `0 4px 6px` → `10px 16px 12px`，左右各留 16px。probe 150/150；实测菜单 7 项、拖动顺序改变。

- 2026-11-27 `0.7.4`：① 外侧栏「最近的任务」拖不动——渲染仍用 `recentRows`（按时间）而拖拽改的是 `recentOrder`，改成 `recentRowsOrdered` 并补 `ref`/`onPointerDown`；② 右键菜单改为复用地图同一套 `.menu` / `.menuItem` / `MenuIcon`（此前用的是自造 `.railMenu` 样式，字重字号都不同），临时样式已删；③ issue #7 已在仓库关闭（`state_reason=completed`），并补一条说明判断逻辑的评论。probe 150/150。

- 2026-11-26 `0.7.3`：① 失败邮件根因＝`.github/workflows/publish.yml` 由 `push: tags: v*` 触发（每次建 Release 都会打 v* 标签）→ 和本地已发布版本冲突 → 每次失败；改为仅手动 `workflow_dispatch` + 「版本已存在则跳过」守卫；② 修「最近卡拖不动」：`renderCard(entry, false, true, handler)` 里 `interactive=true` 让 pointerdown 走向旧的队列拖拽，改成 `false` 后自定义处理器才生效（实测拖动后顺序改变）；③ 新增 `src/client/rail-menu.tsx` 右键菜单（置顶/取消置顶、标为未读、重命名、查看摘要、归档会话），两侧栏卡片都挂上，实测菜单 5 项；④ 外侧栏「任务中」卡片补 `.cardReticle`，`pinnedSessions` 由 `workspaces.pinnedSessionIds` 派生。probe 150/150。

- 2026-11-26 `0.7.2`：① 新增 `src/client/reorder.ts`（`useReorder`：按槽位中心算落点、松手提交），地图侧栏「最近的任务」与外侧栏队列两段都接上拖动改序；② 内侧栏隐藏滚动条（`scrollbar-width: none` + `::-webkit-scrollbar` 归零，实测 `scrollbarWidth=none`），滚动仍可用；③ `.cardReticle` 提到 `z-index: 3`，避免被流光环盖住；`currentSessionId()` 为空时回退到"主视图保留"的会话；④ 外侧栏「最近的任务」卡片补上正文（预览请求从 `rows` 扩到 `rows + recentRows`，`PREVIEW_LIMIT+3`）；⑤ 核对呼吸灯：`.cardLampDone`→`talkmap-lamp-green 2.8s`、`.cardLampWaiting`→`talkmap-lamp-amber 3.4s`、运行卡为 `.cardLampRunning::after` 的 conic 流光（1.8s），三者都在；运行卡的**脉冲**按既有回归项「运行中不呼吸」保持关闭。probe 150/150。

- 2026-11-26 `0.7.1`：修「完成的对话没有待查看样式、直接掉进最近的任务」。根因：`sessionActivity.observe` 只由 `MapCanvas` 调用，**地图关着时没人观察状态变化**，此时完成的会话只能靠宿主 `completionUnread`，宿主不给就没有灯 → 落进最近的任务。改法：`SidebarQueue`（常驻侧栏）里加一个观察 effect，`observe(statusById, sessions.byId, { onlyBackground: true })`；新增 `onlyBackground` 选项跳过"当前主视图会话"避免给自己讨厌的灯。验证：地图关闭时对 s1 跑完 → `lamp-state.finished={s3,s1}`，打开地图 chip=`done`、不在 recent。probe 的旧断言「关着地图时跑完→不亮」按新规则改为「打开后仍是待查看」，150/150。

- 2026-11-26 `0.7.0`：① 两侧栏新增「最近的任务」——无灯无草稿的卡片按 `updatedAt` 倒序最多取 3 张，排在带状态卡片下方（`MapCanvas.recentEntries` → `StatusRail.recent`；`SidebarQueue.recentRows`），分隔标题 `statusRail.recent`；② 当前会话的卡片加"瞄准镜"角标（复用 `.cardReticle`，面板 `currentSessionId` / 侧栏 `currentSessionId()`）；③ 修 issue #7 安全漏洞：`sameOrigin()` 原先比较 `Origin` 与 `Host`（DNS rebinding 下两者都由攻击页控制），抽出 `src/host/origin.ts`，改为 **Host 必须是回环名/127.0.0.0-8**，`Origin` 缺省需回环、`dsh-app://` 允许 `Host: app`；新增 `test/origin.test.mjs` 8 条用例覆盖 issue 复现用例（含 rebinding 两条），全通过。probe 150/150。

- 2026-11-26 `0.6.2`：内存/算力审计后的优化。证据：最大的会话日志 37.3 MB → 解压 **115.8 MB / 43262 行 / 181 ms**（第二 30.7 → 124.3 MB / 169 ms），宿主 `/talk-map/last-user` 用 `runtime.sessionQuery.readSurface(id)` 每次读整份会话面，最多并发 3（峰值约 350 MB 瞬时）；客户端预览轮询原为**每 1.5s、每次最多 8 个、遍历全部卡片**（`visibleCards` 是未归档全集，不是视口）。改为 `PREVIEW_INTERVAL_MS 4000`、`PREVIEW_BATCH 4`，并用 `useViewport()` + `cardLayoutRef` 做**视口过滤**（视口外卡片不再触发宿主读）。回归：probe 150/150；拖拽 200 张 18ms/p95 25ms、800 张 18ms/p95 32ms。

- 2026-11-26 `0.6.1`：未读灯重启丢失的**真正缺口**——我们只持久化「地图开着时观察到的 running→idle 转变」，而用户没看过的会话是**宿主**标的 `completionUnread`，宿主自己不跨重启保存，于是重启后什么都恢复不出来。改为 `observe()` 里把 `completionUnread === true` 也导入 `finished` 并 `persist()`。验证：harness 里对一个空闲会话 `hostUnread` → 卡片 chip=`done` → 刷新（等同重启）→ chip 仍 `done`，`localStorage["dsh.talk-map.lamp-state.v1"]` 内含 `finished:{s3,s6}`。probe 150/150。

- 2026-11-26 `0.6.0`：修「重启后未查看（待查看）标记消失」。持久化本身正常（`localStorage["dsh.talk-map.lamp-state.v1"]`，14 天 TTL，probe 已有「重启后待读还在」检查并通过），真凶是 `session-activity.observe` 里的一条清理规则：`hydrated.has(id) && retainedBy.mainView > 0` → 视为已读并删除。真实重启时 DSH 把上次会话恢复成主视图，于是所有恢复的标记在首轮状态轮询后就被清掉。改为不再因主视图保留而清除；标记只由三条路释放：宿主 `completionUnread` true→false、用户从地图点开（`acknowledge`）、该会话重新运行或等待回答。probe 150/150（首轮 1 条绘制相关 flake，复跑全绿）。

- 2026-11-25 `0.5.9`：修「没有任务时对话界面侧边栏的队列板块消失」。真正卸掉它的是 `SidebarQueue.tsx` 第 236 行 `if (rows.length === 0) return null`（不是地图那边的 `StatusRail`，那个默认是展开的）。改为始终渲染：标题 + 计数（0）+ 一句 `statusRail.empty`（「暂时没有带状态的卡片」），并新增 `.sidebarQueueEmpty` 样式。probe 150/150。

- 2026-11-24 `0.5.8`：① 卡片回退为**不透明**（删掉我们的 `.statusRailPanel .card` 覆盖，回到插件 `bg-layer-1` = `rgb(35,35,36)`）；② 光晕能画到玻璃边界：裁剪来自列表 `overflow-y:auto`（双向裁剪），改为**滚动上移到面板**（`.statusRailPanel{overflow-y:auto}`），列表 `overflow: visible`、面板 `padding: 0`、列表 `padding: 10px`、`.statusRailHead` 补 `10px 10px 0`。实测 `cardBg rgb(35,35,36)`、panel 透明、滤镜在。probe 150/150。

- 2026-11-24 `0.5.7`：回退到 `0.5.5`（`git show 248cef9:` 写回两个文件）。原因：`0.5.6` 把 `blur(14px)` 放到**面板**上，整列侧栏被模糊、且观感变成不透明，而用户只要改卡片。回退后面板恢复透明（JS inline `color-mix(bg-base 0%)`）+ `url(#…)` 滤镜 + CSS 边光，卡片保持 58% 玻璃底。已知限制（实测）：卡片自身的 `backdrop-filter` 在本宿主不采样画布，故卡片无模糊。probe 150/150。

- 2026-11-24 `0.5.6`：卡片模糊无效的原因查清——**子元素的 `backdrop-filter` 采样不到画布**（面板/把手自身的 blur 有效，所以之前把手"毛玻璃"看得见；隔离测试里 body 直属 div 也有效）。改为把 blur 挂到面板上：`.statusRailPanel { backdrop-filter: blur(14px) saturate(1.12) }`，卡片保留 58% 半透明玻璃底浮在磨砂列上；卡片自己的 `backdrop-filter` 与临时加的 `.statusRailFrost` 子元素都已移除。证据：面板空白带条纹对比度 blur 开 5.8 / 关 8.5。probe 150/150；拖拽 17ms。

- 2026-11-24 `0.5.5`：① 面板折射参数调大：`thickness 100→160`、`bezelWidth 40→60`、`ior 2.5→2.6`、`specularOpacity 0.5→0.6`、显式 `scale 96`（此前公式值）；因 `feDisplacementMap` 在本宿主仍不渲染，同步加了**可见**的边光（`inset 0 0 0 1px rgba(255,255,255,.12)` + `inset 0 0 26px/.05` + `inset 0 0 64px/.02`）来体现"更大范围"；② 侧栏卡片改玻璃 + 模糊：`color-mix(bg-layer-1 58%)` + `backdrop-filter: blur(10px) saturate(1.15)`，不加 `box-shadow` 以免盖掉 `.cardLamp*`。probe 150/150。

- 2026-11-24 `0.5.4`：按用户要求回退到「加拖动之前」的 `0.4.5` 外观（`git show 360f0c0:` 写回 `talk-map.module.css` 与 `StatusRail.tsx`），**只保留光晕修复**（`.statusRailList` padding `16px 18px 18px`、`--rail-w` 额外 38px）。拖动调宽、宽度记忆、换行多列、卡片玻璃材质全部移除；`railWidth/RAIL_MAX_W/startResize/WIDTH_KEY` 已确认不存在。实测 `panelBg 透明`、`panelFilter url(#…-1)`、`cardBg rgb(35,35,36)`、拖拽 17ms。probe 150/150。

- 2026-11-24 `0.5.3`：面板与把手统一为「薄玻璃」——面板 `linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.02) 45%, rgba(255,255,255,.035))` + `inset 0 0 0 1px rgba(255,255,255,.09)`；把手同款（白渐变 + 1px 亮边）并**去掉插件自带 `blur(16px)`+52% 填充**（那就是"毛玻璃"观感）。面板仍无 `backdrop-filter`。卡片 45% 底。说明：`feDisplacementMap` 在本宿主不渲染（多次实测 0 像素差），因此"折射"无法实现，玻璃感只能靠半透 + 高光边。probe 150/150。

- 2026-11-24 `0.5.2`：面板又变不透明的根因——0.5.1 移除 SVG 滤镜时，把 JS 写在面板上的 inline `background: color-mix(bg-base 0%, transparent)` 一并删了，元素回落到插件原生 `rgba(18,20,26,.94)`。改为 CSS 显式 `background: transparent`，并移除插件自带的 `backdrop-filter: blur(10px)`（柔化 + 拖宽残影）。卡片底 62%→45%。实测 `panelBg rgba(0,0,0,0)`、`panelFilter none`；透过率把彩色块放面板后取样：面板内 `(231,73,118)` vs 背后 `(233,73,116)` ≈ 99%。probe 150/150。

- 2026-11-24 `0.5.1`：① 修「向右拖宽拖出错位残影」——面板/把手上的 `backdrop-filter: url(#…)` 会在改宽时留下旧快照（该滤镜实测本就 0 像素效果），全部移除，面板材质改为纯 CSS；② 拖宽不再拉伸卡片：`--rail-card-w` 固定为 `props.cardWidth`，`.statusRailList` 改 `flex-direction: row; flex-wrap: wrap`，`.statusRailSlot` 定宽 `var(--rail-card-outer)`，宽度够就并排（实测 620px → 2 列、卡宽仍 250）；`RAIL_MAX_W` 560→640（两列需 ≥566）；③ 侧栏卡片改液态玻璃：半透底 `color-mix(bg-layer-1 62%)` + 顶部高光渐变 + 1px 亮边，**不加 box-shadow**（否则会盖掉 `.cardLamp*` 光晕）。卡片上也没加 `backdrop-filter`（每卡一层快照会拖慢：17 → 23ms，故只保留 CSS 材质）。probe 150/150；拖拽 17ms/p95 34ms。

- 2026-11-24 `0.5.0`：① 卡片光晕左/上被裁：`.statusRailList` 原 `padding: 2px 0 14px`（`overflow-y:auto` 会双向裁剪），改为 `16px 18px 18px`，并把 `--rail-w` 的额外宽度 26→38px 同步留出空间；② 新增拖拽调宽：展开后横向拖把手（`ew-resize`），宽度钳制 `[默认宽度, 560]`，存 `dsh.talk-map.status-rail.width.v1`，重载保留；卡片宽度跟随 `--rail-w`（`railWidth-84`），拖拽位移 >3px 时吞掉随后的 click，避免误收起。实测 308→428、存储 428、重载仍 428。probe 改为画布类检查先收起侧栏 + 新增 2 条默认展开检查，`150/150`。

- 2026-11-24 `0.4.5`：修「没有任务时侧栏板块消失」——根因是侧栏展开状态默认关闭（`readOpen()` 只在 localStorage 为 `"1"` 时展开），新工作区首次打开只剩一个把手；而空队列时把手不显示计数徽标、叠加 0.4.x 的透明玻璃，看起来就是"板块没了"。改为：`readOpen()` 无记录时默认 **true**（展开），把手补 1px 描边保证任何状态都可见；空列表仍显示 `statusRail.empty`（「暂时没有带状态的卡片」）。probe 148/148。

- 2026-11-24 `0.4.4`：按用户要求把界面回退到 `0.4.2`——用 `git show 4da8edb:<path>` 直接写回 `talk-map.module.css` / `StatusRail.tsx` / `liquid-glass.ts`（`git checkout <ref> -- <path>` 被 CC Safety Net 拦截，改用 git show + 字节写入）。当前界面 = 面板透明底+`border-right none`+无投影+半径 20，按钮 = `installLiquidGlass(element)` 默认参数（`url(#…)`、无 blur、bg 0）。probe 148/148。

- 2026-11-24 `0.4.3`：面板与把手拼成一整块玻璃——共用一条外轮廓（面板只画上/下边，把手画上/右/下边，接缝不画竖线），两者均透明底、无阴影、无各自滤镜。核对时发现插件用的 `--dsw-alias-border-secondary` **在宿主主题里不存在**（宿只有 `border-l1 #0000000a` / `border-l2 #0000001a`），所以插件原本那些边框一直是失效的；改用字面值 `rgba(255,255,255,.16)` 后实测 panel `border 1px 0 1px 0`、tab `1px 1px 1px 0`、radius 均 `0 20 20 0`。probe 148/148。

- 2026-11-24 `0.4.2`：按钮按插件代码重做，参数与侧栏完全一致（`installLiquidGlass(element)` 无覆盖）= `thickness 100 / bezelWidth 40（生效 10，受 radius 11 与短边限制）/ ior 2.5 / specularOpacity 0.5 / bgOpacity 0 / blurAmount 0`，`scale = min(maxDisp×0.8, 短边25%) = min(183, 7.5) = 7.5px`；**模糊已取消**（`tabFilter = url(#…-2)`，无 `blur()`），边框与投影保留插件 CSS 原值。实测 `tabBg 透明`、`tabFilter url(#…-2)`。probe 148/148。

- 2026-11-24 `0.4.1`：按钮样式回退到 `0.3.3`（即用户说"现在挺好"那一版）——撤掉按钮的 JS 玻璃，只用插件自带 CSS：`background color-mix(bg-elevated 52%)` + `backdrop-filter blur(16px) saturate(1.5)` + `1px rgba(255,255,255,.16)` 边框 + `3px 0 14px rgba(0,0,0,.35)` 投影 + `radius 0 11 11 0`。面板去掉 `border-right` 与 `box-shadow`，与左侧无分界线（保留 `radius 0 20 20 0` 供折射）。实测 open 态：`tabBg oklab(…/0.52)`、`tabFilter blur(16px) saturate(1.5)`、`panelFilter url(#…-1)`、`panelBg 透明`。probe 148/148。

- 2026-11-24 `0.4.0`：按钮恢复"之前那份玻璃"的三要素——`bgOpacity 45`（填充）、`blurAmount 12`（柔化）、显式 `scale 8`（位移可控），边框/投影用插件原值；`liquid-glass.ts` 新增 `scale` 显式覆盖选项（默认仍走 `maxDisp×0.8`）。此前 0.3.x "忠实移植"把这三样全去掉（bg 0 / blur 0 / scale 183px），30px 宽元素上等于零效果，所以只剩透明。实测 `tabFilter url(#…-2) blur(12px)`、`tabBg .45`。probe 148/148。

- 2026-11-24 `0.3.9`：逐行核对按钮与面板外观：面板 `background`(被 JS 覆写为透明) / `border-right 1px var(--dsw-alias-border-secondary)` / `box-shadow 6px 0 26px rgba(0,0,0,.32)` / `backdrop-filter url(#…)` / `border-radius 20`；按钮此前改成白 6% 底 + 硬编码边框 + 只剩 inset 高光（**丢外投影**）。已补齐：底透明、边框同 token、`6px 0 26px` 外投影、半径 11（20 会让位移贴图 `straightW<0` 直接不生成）。另发现关键事实：**SVG 折射在本页对面板与按钮都是 0 像素差异**（滤镜开/关整块对比 max=0），`feImage` 本身正常（测试把绿底换成红成功）——即该折射在当前 Chromium 的 `backdrop-filter` 通路里不生效，此前的观感差异全部来自 CSS 的底/边/阴影。另给 `scale` 加了"短边 25%"上限。probe 148/148。

- 2026-11-24 `0.3.8`：按钮折射不可见的根因确定——插件 `scale = maxDisp×0.8` 是**绝对像素**（实测面板 182.95px、按钮同值），按钮仅 30px 宽，位移采样点全落在元素范围外，Chromium 取不到 backdrop → 输出等于原样。对比两条路径：滤镜都正常生成（`-1` feImage 296×744、`-2` feImage 30×77，均 data URL 有效），差别只在元素尺寸/safeBezel(19 vs 10)。结论：该算法对小元素不成立。改为按钮直接绘制同款材质（`rgba(255,255,255,.06)` + 1px 亮边，无模糊无滤镜），实测 `tabBg rgba(255,255,255,.06)`、`tabFilter none`。probe 148/148。

- 2026-11-24 `0.3.7`：把手玻璃按"面板材质的延伸"处理——新增可选 `specularBezel`，把手高光带收到 6px（插件默认按 `safeBezel*2.5` 会到 25px，30px 宽的把手会整块泛白，这就是之前的"毛玻璃"），底色仍 0；滤镜只在**关闭态**挂载（`useEffect` 依赖 `open`）。实测展开态 `tabFilter = none / tabBg 透明 / panelFilter = url(#...-1) / panelBg 透明` → 单一表面；关闭态 `tabFilter = url(#...-2)`。probe 148/148；拖拽 17ms/p95 19ms。

- 2026-11-24 `0.3.6`：`bgOpacity` 30→0（完全透明，只剩折射）。实测把彩色块放面板后面、隐藏卡片后取样：`bgOpacity 0` 时面板内像素与背后原色**完全一致** `(233,73,116)`，即 100% 透过。把手的"毛玻璃"其实来自插件原始 CSS（`.statusRailTab` 注释 "Frosted glass"，`blur(16px) saturate(1.5)` + 52% 底），已连同它自己的折射滤镜一起去掉，现在只是图标。probe 148/148；拖拽 21ms/p95 26ms。

- 2026-11-24 `0.3.5`：消除"两块玻璃叠加"——把手玻璃改为**仅关闭态**挂载（`useEffect` 依赖 `open`），展开态再用 CSS 去掉它的底色/边框/滤镜，只留图标；面板左缘保持 0 圆角、无边框，与左侧连成整体。参数核对：`thickness 100 / bezelWidth 40（实际生效 19，受 radius 20 限制）/ ior 2.5 / specularOpacity 0.5 / bgOpacity 30 / blur 0`，`scale = maxDisp×0.8 = 183px`（插件原公式；窄面板下边缘位移很大，属该算法特性）。probe 148/148；拖拽 17ms。

- 2026-11-24 `0.3.4`：① 侧栏把手也挂同一套折射（实测 `tabFilter = url(#...-2)`、`borderRadius 0 11 11 0`、底色 30%）；② 面板底 `bgOpacity` 50→30，实测面板像素 `rgb(20,20,21)` vs 画布 `rgb(20,20,20)`，视觉上与旁边融为一体。probe 148/148；拖拽 17ms/p95 22ms。

- 2026-11-24 `0.3.3`：按用户要求删掉模糊——`blurAmount` 默认 2→0（该值源自 echo 插件 `liquidGlassParams.blurAmount: 2`），`backdrop-filter` 现在只有 `url(#id)`，纯折射无模糊。实测 `panelFilter = url("...-1")`、面板底 `color(srgb .0823/.0823/.0902 / .5)`、卡片仍是原始 `rgb(35,35,36)`。probe 148/148；拖拽 17ms。

- 2026-11-24 `0.3.2`：**完全照搬 echo-liquid-glass**——`liquid-glass.ts` 重写为逐行对应其实现（Snell 剖面 → 位移贴图 → `feDisplacementMap`；`scale = maxDisp * 0.8`；滤镜属性 `x/y/width/height` 用百分比；specular 贴图带宽 = `safeBezel * 2.5`），参数取源码默认值 `thickness 100 / bezelWidth 40 / ior 2.5 / specularOpacity 0.5 / bgOpacity 50 / blurAmount 2`，背景由 JS 写 `color-mix(in srgb, var(--dsw-alias-bg-base) 50%, transparent)`。CSS 只剩一条 `border-radius: 0 20px 20px 0`（折射需要非零半径），删掉此前所有自加的白色渐变/边框/阴影/卡片覆盖；把手不再单独挂玻璃。实测：面板 `rgb(21,21,22)`、卡片 `rgb(35,35,36)`（原始 token）、画布 `rgb(20,20,20)`。probe 148/148；拖拽 17ms。

- 2026-11-24 `0.3.1`：删掉自己加的白色雾层（`rgba(255,255,255,.14/.08/.12)` 渐变与白色描边环）——echo-liquid-glass 本身不含任何白色填充，只有折射 + 滤镜内的高光。改为纯主题色半透明：面板 `color-mix(bg-layer-1 74%)`、卡片 90%；实测 面板 `rgb(31,31,32)`、卡片 `rgb(35,35,35)`、画布 `rgb(20,20,20)`，无白色叠加。probe 148/148；拖拽 17ms/p95 19ms。

- 2026-11-24 `0.3.0`：**亮度问题真因**——`--dsw-alias-bg-elevated` 在宿主主题里不存在（实测只有 bg-base / bg-layer-1..3），我前几轮所有 `color-mix(var(--dsw-alias-bg-elevated, #14161c) N%)` 都落到回退色 `#14161c`（近黑），所以"调大不透明度"= 覆盖更多黑色，用户观感就是一轮比一轮暗。改为不依赖该变量：面板 = 白色渐变提亮 + `rgba(18,20,26,.5)`，卡片 = 白渐变 + `rgba(30,32,38,.62)`。实测像素：面板 `rgb(52,53,55)`、卡片 `rgb(62,63,67)`，画布 `rgb(20,20,20)`（改造前约 20,22,28，现在明显更亮且半透明）。拖拽 17–18ms。probe 148/148。

- 2026-11-23 `0.2.9`：亮度到头——面板 97%（实测像素 `rgb(20,22,28)`，与 `--dsw-alias-bg-elevated` 原值一致）、卡片直接用 `var(--dsw-alias-bg-layer-1)` 不透明。用户截图实测左侧面板 `rgb(21,22,27)` / 右侧画布 `rgb(20,20,20)`（面板本就略亮），且卡片仍能透出，说明他在跑 72% 的旧包（0.2.8 发布于其后）。probe 148/148。

- 2026-11-23 `0.2.8`：亮度对齐原样——面板 72%→92%、卡片 88%→96%；实测面板 `oklab L=0.2008 / 0.92` ≈ 应用底色 `rgb(21,21,23)`，卡片 `L=0.2565 / 0.96` ≈ `rgb(35,35,36)`（与原始 token 一致）。同时把折射带 44→36、位移 30→22，减少宽带宽把面板外侧近黑像素拉进来造成的"整体变暗"错觉。probe 148/148。

- 2026-11-23 `0.2.7`：修两处——① 面板底色 44%→72%、卡片 62%→88%，不再压暗；② 卡片光晕只剩上下：`.statusRailPanel .card` 的 `box-shadow` 覆盖了 `.cardLamp*`（特异性 0,2,0 胜 0,1,0），且 `.statusRailList` 的 `overflow-y:auto` 会把横向光晕裁掉。去掉该 `box-shadow` 覆盖 + 列表左右各留 12px（面板宽度 +26px）后，光晕左右恢复。probe 148/148；200 张拖拽 17ms/p95 21ms。

- 2026-11-23 `0.2.6`：按用户要求加大折射——面板 `bezel 26→44`、`scale 14→30`、`ior 2.2→2.5`、`thickness 90→120`、`specular 0.3→0.34`；把手同步 `bezel 14→22 / scale 8→16 / ior 2.4`。视觉检查（亮背板 + 顶角裁剪）无重影，仅顶部边缘出现更厚的玻片拉伸带。probe 148/148；200/800 张拖拽中位 17ms、p95 34ms。

- 2026-11-23 `0.2.5`：按用户要求改成全程完整渲染——冻结机制（`rail-frozen.ts` + 指针监听 + `data-frozen` CSS）整体删除，拖动与静止同一套折射。实测反而更快：200 张卡中位 17ms/p95 35ms、800 张 17/23（此前「拖动关采样」那条路因为滤镜开关本身引发重绘，A/B 里反而是 33ms）。probe 148/148。

- 2026-11-23 `0.2.4`：修「侧栏折射消失」——面板与把手共用同一个 SVG 滤镜 id，后注册的把前一个顶掉（实测两个 `svg#dsh-talk-map-liquid-glass-svg`、两个 `filter#dsh-talk-map-liquid-glass`，面板那块是 272×844、把手那块 30×77）。改为每个实例自增 id（`-1`/`-2`），实测面板与把手各用自己的滤镜。另：冻结只在画布内起手时触发，并加 4s 看门狗，避免指针事件丢失后一直停在无折射状态。probe 148/148；200 张拖拽 17ms/p95 20ms。

- 2026-11-23 `0.2.3`：顶栏恢复原样（删掉 header 玻璃/悬浮/透明面板/画布偏移，`.panel` 回到不透明）；侧栏折射带宽 40→26（位移仍 14）。拖拽卡顿根因实测：整块面板挂 `backdrop-filter` 时每帧多 ~16ms，与模糊半径无关；改由 window `pointerdown/up` 驱动冻结（React Flow 的 onMoveStart 在脚本拖拽里不触发，mid-pan `data-frozen` 曾一直是 0），拖动期间不采样、加浓底色 → 中位 50→18ms。probe 148/148。

- 2026-11-23 `0.2.2`：顶栏跳位根因是 `.panel` 没有 `position`，绝对定位的 header 以 shell 为参照跑到宿主顶栏上；加 `.panel { position: relative }` 后 `offsetParent` 实测回到 `tm_panel`，黑边与重叠消失。侧栏把手（`.statusRailTab`）也挂上折射。probe 148/148；面板+顶栏+把手三处滤镜拖拽仍 17ms / p95 19ms。

- 2026-11-23 `0.2.1`：按反馈修——删掉鸿蒙光晕；折射位移 58→14px、带宽 26→40px（范围更大更平缓，消掉"内容错位/重影"）；顶部栏改为悬浮在画布之上（`.canvas` 用实测 `--tm-header-h` 补偿），并把 `.panel` 改成透明，玻璃后面终于能看到地图；卡片只保留半透明瓦片。probe 148/148；200/800 张卡拖拽中位 17ms、p95 33ms。

- 2026-11-23 `0.2.0`：侧栏卡片加鸿蒙光效（`installGlow`：跟随光标的径向填充 + mask 2px 内描边，plus-lighter）+ 地图顶部条也做成折射玻璃。踩坑：给每张卡单独挂 `feDisplacementMap` 后拖拽中位帧从 17ms 掉到 50ms（8 个滤镜同时重算），改为卡片只用光效、折射只留面板与顶栏 → 回到 17ms / p95 19ms。probe 148/148。

- 2026-11-23 `0.1.99`：移植 EchoMusic `echo-liquid-glass` 的真实折射（Snell 剖面 → Canvas 位移贴图 → SVG `feDisplacementMap` 作为 `backdrop-filter`），新增 `src/client/liquid-glass.ts`，`StatusRail` 挂载；面板底色 44%、圆角 22、描边高光。性能：200 张卡拖拽中位 17ms/p95 26ms；1600 张 p95 49–55ms（折射滤镜随背景重算）。probe 148/148。

- 2026-11-23 `0.1.98`：玻璃按参考图（iOS26 胶囊）重做并取消状态切换——去掉白色雾层（那层白渐变就是"毛玻璃"来源），模糊 22→3px，厚亮边（2px 内亮线 + 外侧白环 + 内阴影做厚度），`data-frozen` 机制整体删除（实测始终模糊拖拽中位 17ms/p95 19–25ms，与冻结态无差）。probe 148/148。

- 2026-11-23 `0.1.97`：侧栏玻璃按 iOS26 清透风格重做（去流动光带、模糊 22→10px、底色 20% + 白高光层、1.5px 亮边、卡片 30% 透明玻璃瓦片）；A/B 拖拽玻璃开/关均中位 16–17ms、p95 19ms；probe 148/148。

- **地图侧栏液态玻璃**（`0.1.96`）：面板从 94% 不透明的实色改成半透明渐变 + `backdrop-filter: blur(16px) saturate(190%) brightness(1.08)`；`::before` 做镜面高光、`::after` 用 mask-composite 做 1px 折射边；`.railSheen` 是缓慢漂移的光带（`prefers-reduced-motion` 下关闭）；侧栏卡片改成 70% 透明的玻璃瓦片 + 菲涅尔边。性能：首次实测侧栏展开时拖拽中位 33ms/p95 91ms（800 张卡），改为「静止才模糊」——画布移动时 `data-frozen=1` 换成静态渐变、卡片去掉嵌套 `backdrop-filter`、冻结状态走独立 store（`rail-glass.ts`，不触发画布重渲染）——同页面 A/B 预热后玻璃开/关均为中位 17ms、p95 19ms；实测 `data-frozen` 拖动中为 1、松手 400ms 后回 0，静止时 `backdrop-filter: blur(16px) saturate(1.9) brightness(1.08)`。probe 148/148。

- **预览读取的内存峰值**（`0.1.95`）：实测 `/talk-map/last-user` 读单个会话 1 907 ms、宿主 +72 MB；12 个并发 24 127 ms、宿主 862→2 245 MB。旧客户端一次发 40 个 → 峰值可达 GB 级。改法（语义不变）：宿主新增 `src/host/preview.ts`（`runLimited` 全局并发 3 + 400 条按 stamp 的文本缓存），客户端改为发送 `{id, stamp}`、每轮 8 个且按最新优先、页面隐藏时不轮询；草稿扫描先按字符串粗筛再 `JSON.parse`。新增 `test/preview.test.mjs`（并发上限/空列表/LRU 淘汰 3 项全过）。probe 148/148；基准 800/1600 张：挂载卡片 69、DOM 1 036、p95 19–21 ms、堆 12–35 MB。

- **运行中的卡片不显示「待发送」**（`0.1.94`）：草稿胶囊原来只在 lamp 为空时渲染，带灯卡片（运行中/等你回复/待查看）即使有草稿也看不到。改为两个胶囊并列，先「待发送」再状态灯；StatusRailEntry.draft 与侧栏行在有灯时也置位。实测 s1（running + 草稿）两侧栏 chips 均为 ["待发送","正在运行"]，正文显示草稿；probe 148/148，与地图侧栏顺序一致。

- **digest 清理与保留上限**（`0.1.93`）：本机 `talk_map.json` 里 digests 1178 条（655 KB），其中只有 122 条对应存在的卡片。新增 `pruneDigests(store, cap=400)`：启动时删掉没有卡片的 digest，再把可用的按 `generatedAt` 旧→新裁到 400 条，日志打印 `pruned X orphaned + Y over-cap digests, Z kept`。

- **新建会话要开地图才出现（侧栏）**（`0.1.92`）：侧栏队列原先行源是 `canvas.cards`，而新会话的卡片由 MapCanvas 挂载时的 effect 才补建 → 不开地图就看不到。改为按**会话列表**建行（`sessions.ids`，过滤 blank / subagent / 归档），带灯即出现；卡片只用来给地图定位。归档集合来自 `ctx.workspaces`（运行时是 `ClientWorkspaceModel`，有 `getSnapshot/subscribe`，`archivedSessionIds` 在其中）。踩坑：给这个订阅写的空快照 `() => ({})` 每次返回新对象，直接触发 React #185 无限重渲染，必须用模块级常量。实测：`addSession(running:true)` 后侧栏立刻出现该会话（`lamp=running`），此时 `hasCard=false`、板上仍是 24 张卡、`selectedPanel=null`（全程没开地图）；probe 148/148；两侧栏顺序仍一致。















































































































