import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b865 · ').join('b866 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.66'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.65`').join('最新 `0.8.66`')
const entry = [
  '## 已完成',
  '',
  '- 2026-12-01 `0.8.66`：给"开图后几秒内拖动仍卡"补上**手势感知**：新增 `src/client/interaction.ts`——全局 passive 监听 `pointerdown / pointermove / wheel / keydown` 记录最后交互时间，`isInteracting(600)` 判断是否正处于手势中。预览预热（每 1.2s 起一次 Host 读取、读完 setState）在手势期间直接顺延 600ms，不再和拖动抢同一帧提交；相机 ref 与 `onMove` 保持 0.8.65 的行为。自动同步**没有**加这个门（一次性任务，probe 里连续鼠标事件会让它被永久推迟 → 「新建的对话排到文件夹最前」「装不下时出现堆叠格子」两条直接失败），已回退。实测：`probe 151/151`；30 步拖拽平移长任务 0、渲染帧 70。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
