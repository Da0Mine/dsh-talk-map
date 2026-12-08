import fs from 'node:fs'
const f = 'PROGRESS.md'
let t = fs.readFileSync(f, 'utf8')
const entry = [
  '- **开图卡顿的实测归因（2026-12-08，用户 F12 trace）**：`Trace-20261208T135803.json.gz`（9.71s，158672 事件）解析结论——① **没有任何长阻塞任务**：>50ms 的任务只有 8 个，最长 256ms；② 主线程在开图后 2–4s 持续 ~50–70% 占用：宿主 `index-*.js` JS 500ms/s、样式重算 170–200ms/s、绘制 220–240ms/s；③ 插件侧（`client.js`）只有 20–85ms/s，全部插件调用内部嵌套的宿主 JS 为 **0ms**；④ 样式重算 542 次中 64 次影响 >500 元素，出现「每 ~100ms 重算 ~991 元素」的规律（典型的父级 CSS 变量/类切换的广域失效）；⑤ 2264 次 `V8StackTraceImpl::capture` 全部来自宿主 bundle 的 microtask 链——录音时 DevTools 的异步栈采样开销，不是代码问题。**结论：这不是本插件画布的成本，是宿主切面板后的重渲染 + 广域样式失效**；插件侧 0.8.64–0.8.70 的优化到此为止，除非有宿主侧的对比数据。',
].join('\n')
t = t.replace('## 坑与未决\n\n', '## 坑与未决\n\n' + entry + '\n')
fs.writeFileSync(f, t, 'utf8')
console.log('已写入 PROGRESS')
