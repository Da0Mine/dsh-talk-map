import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')

// 开图时先把前 N 张卡挂上去，其余在空闲帧里分批补：100+ 张卡一次性挂载会把主线程占住
// 一到两秒，期间点击、拖动全都没反应。
const anchor = `  const nodes = isSelecting && frozenRef.current !== null ? frozenRef.current.nodes : liveNodes`
if (!t.includes(anchor)) throw new Error('nodes line missing')

const injected = `  /**
   * Boot budget: a 100+ card board used to mount every node in one commit, which blocked the main
   * thread for a second or two — during that window clicks and drags simply did not respond.
   * Mount a first page immediately, then stream the rest in idle slices.
   */
  const BOOT_NODE_PAGE = 24
  const BOOT_NODE_STEP = 40
  const [mountLimit, setMountLimit] = useState(BOOT_NODE_PAGE)
  useEffect(() => {
    if (liveNodes.length <= mountLimit) return undefined
    let cancelled = false
    const grow = (): void => {
      if (cancelled) return
      setMountLimit(current => Math.min(liveNodes.length, current + BOOT_NODE_STEP))
    }
    const idle = (globalThis as unknown as { requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => void }).requestIdleCallback
    const timer = window.setTimeout(grow, 120)
    if (typeof idle === 'function') idle(grow, { timeout: 600 })
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [liveNodes.length, mountLimit])

  const bootNodes = liveNodes.length > mountLimit ? liveNodes.slice(0, mountLimit) : liveNodes
  const nodes = isSelecting && frozenRef.current !== null ? frozenRef.current.nodes : bootNodes`

t = t.replace(anchor, injected)
fs.writeFileSync(f, t, 'utf8')
console.log('分批挂载已加入')
