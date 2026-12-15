import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')
const before = `        // A board with hundreds of cards must not mount them all: only the viewport (plus
        // React Flow's own buffer) is rendered. Below the threshold nothing changes.
        onlyRenderVisibleElements={// Virtualise early: a 100-card board was rendering every node and every glow at once.
    Object.keys(visibleCards).length > 30}`
if (!t.includes(before)) throw new Error('virtualisation prop not found')
t = t.replace(before, `        // Virtualisation removed 2026-12-14: with onlyRenderVisibleElements on (boards over 30
        // cards), dragging a workspace frame made React Flow re-evaluate visibility every frame and
        // unmount/remount whole swathes of the board — the map visibly flashed. It never showed a
        // measurable speed-up when it was introduced either, so render the board plainly.`)
fs.writeFileSync(f, t, 'utf8')
console.log('onlyRenderVisibleElements 已移除')
