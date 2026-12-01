import fs from 'node:fs'

// MapCanvas：交互期间推迟后台工作
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')

  if (!t.includes("from './interaction.ts'")) {
    t = t.replace(/^import /m, `import { isInteracting, noteInteraction } from './interaction.ts'\nimport `)
  }

  // 1) 预热：手势期间不发起读取，稍后再来
  t = t.replace(
    `      if (cancelled) return
      const chunk = todo.splice(0, PREVIEW_WARM_BATCH)`,
    `      if (cancelled) return
      // Never read the Host in the middle of a pan/drag: the commit that follows lands on top of
      // the gesture, which is what made the first seconds after opening feel sticky.
      if (isInteracting(600)) {
        setTimeout(step, 600)
        return
      }
      const chunk = todo.splice(0, PREVIEW_WARM_BATCH)`,
  )

  // 2) onMove 里记一次交互
  t = t.replace(
    `            onMove={(_event, viewport: Viewport) => {
              cameraRef.current = viewport
            }}`,
    `            onMove={(_event, viewport: Viewport) => {
              cameraRef.current = viewport
              noteInteraction()
            }}`,
  )

  // 3) 自动同步：手势中推迟
  t = t.replace(
    `    const schedule = (work: () => void): void => {`,
    `    const schedule = (work: () => void): void => {
      // Same rule as the warm-up: let the gesture finish before creating cards.
      if (isInteracting(600)) {
        window.setTimeout(() => { schedule(work) }, 600)
        return
      }`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('交互期间推迟后台任务')
}
