import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

{
  const f = 'src/client/reorder.ts'
  let t = read(f)
  const start = t.indexOf(`      try {
        // Suppress the browser's own ghost image`)
  const end = t.indexOf(`      try {
        // Same payload the host's own rows set`)
  if (start < 0 || end < 0) throw new Error('ghost block not found')
  t = t.slice(0, start) + `      // 0.8.100: NO setDragImage. 0.8.89 added a 1x1 transparent drag image (and removed it on
      // the next tick); that is the one change between 0.8.88 — where the real app's drag worked —
      // and the build where dragging stopped starting. Chromium snapshots the drag image on the
      // next frame, so removing the element first can abort the drag; headless CDP does not care,
      // which is why the offline check stayed green. Let the browser draw its own ghost.
` + t.slice(end)
  write(f, t)
}
