import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')

// useViewport() 在顶层组件里订阅视口：每拖动一帧都会重渲染整个画布（100+ 卡片时就是"拖动卡顿"）。
// 改成 ref + onMove 记录，父组件不再随相机变化重渲染。
t = t.replace(
  `  /** Live camera, read by the preview poll so off-screen cards never trigger a Host read. */
  const camera = useViewport()
  const cameraRef = useRef(camera)
  cameraRef.current = camera`,
  `  /**
   * Live camera, read by the preview poll so off-screen cards never trigger a Host read.
   * Deliberately NOT useViewport(): subscribing the canvas component to the viewport re-rendered
   * every card on every pan frame, which is exactly what made dragging feel stuck. The ref is
   * updated from onMove, which does not cause a render.
   */
  const cameraRef = useRef<Viewport>({ x: 0, y: 0, zoom: 1 })`,
)

// 在 ReactFlow 上补 onMove（每帧只写 ref）
t = t.replace(
  `            onMoveEnd={(_event, viewport: Viewport) => {`,
  `            onMove={(_event, viewport: Viewport) => {
              cameraRef.current = viewport
            }}
            onMoveEnd={(_event, viewport: Viewport) => {`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('相机改为 ref + onMove')
