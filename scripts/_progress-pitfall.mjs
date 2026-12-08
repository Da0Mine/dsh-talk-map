import fs from 'node:fs'
const f = 'PROGRESS.md'
let t = fs.readFileSync(f, 'utf8')
const line = '- **开图后几秒无响应：插件侧假设已连续被证伪**（0.8.64–0.8.70）：虚拟化阈值、自动同步延后、卡片 memo、相机 ref、手势暂停预热、分页挂载、折叠卡片出模型，全部改过；用户反馈「没区别」，且分页挂载反而让卡片一张张出现（已回退）。目前最强假设是宿主 `layout.selectPanel()` 切面板时卸载整个对话视图（长会话卸载/重建在宿主侧），**没有 F12 Performance 录制之前不再盲改渲染**。\n'
t = t.replace('## 坑与未决\n\n', '## 坑与未决\n\n' + line)
fs.writeFileSync(f, t, 'utf8')
console.log('坑与未决已补一条')
