import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `  /* Cancel the list gap so the divider sits 2px under the last queued card. */
  margin: -6px 2px 0;`
if (!t.includes(before)) throw new Error('recent head margin not found')
t = t.replace(before, `  /* Cancel the list gap above AND below: 2px under the last queued card, 2px before the first
     recent card (the gap below the heading was still 8px — the top heading looked closer). */
  margin: -6px 2px -6px;`)
t = t.replace(`  /* The sidebar list gap is 6px, so the same 2px rests on a different correction. */
  margin: -4px 2px 0;`, `  /* The sidebar list gap is 6px, so the same 2px rests on a different correction. */
  margin: -4px 2px -4px;`)
fs.writeFileSync(f, t, 'utf8')
console.log('recent head margin-bottom added')
