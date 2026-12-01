import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 1) 自动同步推迟到首帧之后：与首屏同一次提交里创建几十张卡是"开图卡住几秒"的主要来源
const guardAt = lines.findIndex(line => line.includes("autoSyncedRef.current = true"))
if (guardAt < 0) throw new Error('auto-sync guard not found')
const depsAt = lines.findIndex((line, index) => index > guardAt && line.trim().startsWith('}, [canvasState.phase, canvasState.cards'))
if (depsAt < 0) throw new Error('auto-sync deps not found')

// 包一层调度：把 body 放进 runAutoSync，并在首帧后执行
lines.splice(guardAt + 1, 0,
  '    // Creating dozens of cards inside the same commit as the first paint is what made opening',
  '    // the board feel stuck for a second or two: let the frame land, then do the work.',
  '    const schedule = (work: () => void): void => {',
  '      const idle = (globalThis as unknown as { requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => void }).requestIdleCallback',
  '      if (typeof idle === \'function\') idle(work, { timeout: 900 })',
  '      else window.setTimeout(work, 120)',
  '    }',
  '    const runAutoSync = (): void => {',
)
// 在 deps 之前闭合 runAutoSync 并调用调度（deps 行索引因 splice 后移 8）
const closeAt = depsAt + 8
lines.splice(closeAt, 0, '    }', '    schedule(runAutoSync)')

// 2) 虚拟化阈值 120 → 30：100 张左右的板子也要只渲染视口内的节点
const vAt = lines.findIndex(line => line.includes('onlyRenderVisibleElements='))
if (vAt >= 0) {
  lines[vAt] = lines[vAt].replace(
    'Object.keys(visibleCards).length > 120',
    '// Virtualise early: a 100-card board was rendering every node and every glow at once.\n    Object.keys(visibleCards).length > 30',
  )
}
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('自动同步延后 + 虚拟化阈值 30')
