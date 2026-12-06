import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b868 · ').join('b869 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.69'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.68`').join('最新 `0.8.69`')
const entry = [
  '## 已完成',
  '',
  '- 2026-12-06 `0.8.69`：**回退 0.8.68 的分页挂载**（用户反馈无改善、且卡片一张张出现）。`MapCanvas` 恢复 `nodes = isSelecting ? frozen : liveNodes` 一次性挂载，`BOOT_NODE_*` / `mountLimit` 全部移除；bundle 831.7 → 830.9 kB，`probe 151/151`。结论记录：分页挂载这条假设**被证伪**——开图后几秒的"点击无响应"不是我们挂载卡片的成本。下一步未定，可能方向：宿主 `selectPanel` 切面板时卸载整个对话视图（长会话卸载/重建开销在宿主侧，插件改不到），需要用户给一条 F12 Performance 录制才能定位。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
