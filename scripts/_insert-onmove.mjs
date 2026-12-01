import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 在 onMoveEnd 之前插入 onMove：每帧只写 ref，不触发渲染
const at = lines.findIndex(line => line.trim().startsWith('onMoveEnd={(_event, viewport: Viewport) => {'))
if (at < 0) throw new Error('onMoveEnd not found')
if (!lines.slice(at - 2, at).join('\n').includes('onMove=')) {
  const indent = (lines[at].match(/^\s*/) ?? [''])[0]
  lines.splice(at, 0,
    `${indent}// Per-frame camera bookkeeping without a re-render: the preview poll reads this ref.`,
    `${indent}onMove={(_event, viewport: Viewport) => {`,
    `${indent}  cameraRef.current = viewport`,
    `${indent}}}`,
  )
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('onMove 已插入（行', at + 1, '）')
}
