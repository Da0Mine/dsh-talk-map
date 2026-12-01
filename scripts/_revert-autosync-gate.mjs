import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')
// 自动同步是一次性任务，不该被手势饿死（probe 里连续鼠标事件会一直推迟它）
t = t.replace(
  `    const schedule = (work: () => void): void => {
      // Same rule as the warm-up: let the gesture finish before creating cards.
      if (isInteracting(600)) {
        window.setTimeout(() => { schedule(work) }, 600)
        return
      }`,
  `    const schedule = (work: () => void): void => {`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('自动同步的手势门已撤（只保留预热）')
