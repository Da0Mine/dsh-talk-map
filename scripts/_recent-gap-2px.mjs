import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// outer sidebar: the header gets the same 2px breathing room the inner rail has
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = read(f)
  t = t.replace(`padding: '0 16px 8px', overscrollBehavior: 'contain'`, `padding: '2px 16px 8px', overscrollBehavior: 'contain'`)
  write(f, t)
}

// both: the recent divider heading sits 2px below the last queued card (the list gap of 8 / 6
// is cancelled with a negative top margin, the divider keeps its 1px line + 2px padding)
{
  const f = 'src/client/talk-map.module.css'
  let t = read(f)
  const before = `.statusRailRecentHead,
.sidebarQueueRecentHead {
  margin: 0 2px 0;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);`
  if (!t.includes(before)) throw new Error('recent head block not found')
  t = t.replace(before, `.statusRailRecentHead,
.sidebarQueueRecentHead {
  /* Cancel the list gap so the divider sits 2px under the last queued card. */
  margin: -6px 2px 0;
  padding-top: 2px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);`)
  t = t.replace(`.sidebarQueueRecentHead {
  margin: 0 2px 0;
}`, `.sidebarQueueRecentHead {
  /* The sidebar list gap is 6px, so the same 2px rests on a different correction. */
  margin: -4px 2px 0;
}`)
  write(f, t)
}
