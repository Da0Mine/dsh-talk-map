import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')

const start = t.indexOf(`  // FLIP for status-driven moves; dragging has its own gap logic below.`)
const endMarker = `  }, [order, drag === null])\n`
const end = t.indexOf(endMarker, start)
if (start < 0 || end < 0) throw new Error('FLIP block not found')
t = t.slice(0, start) + `  // (removed 0.8.124) status-driven FLIP: the transient translateY could stick when rAF was
  // throttled or the effect re-ran mid-flight and left the cards translated out of the list
  // (「空了一片区域」). Reordering now is instant; dragging still has its own gap animation.
` + t.slice(end + endMarker.length)

t = t.replace(`  const [shift, setShift] = useState<Record<string, number>>({})
  /** Owns the rAF that clears the FLIP shift; must not be cancelled by the effect cleanup. */
  const shiftClear = useRef(0)
`, '')
t = t.replace(`  const prevTops = useRef(new Map<string, number>())
`, '')
t = t.replaceAll(`        prevTops.current.clear()
`, '')
t = t.replace(`            const style = drag !== null
              ? { transform: \`translateY(\${moved}px)\`, transition: \`transform \${FLIP_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)\` }
              : shift[entry.cardId] !== undefined
                ? { transform: \`translateY(\${shift[entry.cardId]}px)\`, transition: 'none' }
                : { transition: \`transform \${FLIP_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)\` }`, `            const style = drag !== null
              ? { transform: \`translateY(\${moved}px)\`, transition: \`transform \${FLIP_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)\` }
              : undefined`)
fs.writeFileSync(f, t, 'utf8')
console.log('FLIP shift removed from StatusRail')
