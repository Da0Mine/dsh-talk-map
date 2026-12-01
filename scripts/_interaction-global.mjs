import fs from 'node:fs'

// interaction.ts：自动监听指针事件（比在每个组件里手动打点可靠）
{
  const f = 'src/client/interaction.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("addEventListener('pointermove'")) {
    t += `
// Listening globally means every pan, card drag and scroll counts without each component having to
// remember to report it. Passive listeners, no allocation per event.
if (typeof window !== 'undefined') {
  const note = (): void => { lastInteractionAt = Date.now() }
  window.addEventListener('pointerdown', note, { passive: true, capture: true })
  window.addEventListener('pointermove', note, { passive: true, capture: true })
  window.addEventListener('wheel', note, { passive: true, capture: true })
  window.addEventListener('keydown', note, { passive: true, capture: true })
}
`
    fs.writeFileSync(f, t, 'utf8')
    console.log('全局指针监听已加')
  }
}

// MapCanvas：不再需要手动调用 noteInteraction
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `import { isInteracting, noteInteraction } from './interaction.ts'`,
    `import { isInteracting } from './interaction.ts'`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas 只保留 isInteracting')
}
