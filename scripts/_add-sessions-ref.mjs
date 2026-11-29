import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = lines.findIndex(line => line.includes('const localPinSet = useSyncExternalStore'))
if (at < 0) throw new Error('anchor missing')
if (!lines.slice(at, at + 4).join('\n').includes('sessionsRef')) {
  lines.splice(at + 1, 0,
    '  /** Latest session feed for the 500 ms viewing-session poll (timers cannot close over state). */',
    '  const sessionsRef = useRef(sessions)',
    '  sessionsRef.current = sessions',
  )
}
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('补 sessionsRef')
