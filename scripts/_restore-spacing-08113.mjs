import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
for (const f of ['src/client/talk-map.module.css', 'src/client/SidebarQueue.tsx']) {
  const buf = execFileSync('git', ['show', '2d2eac4:' + f])
  fs.writeFileSync(f, buf)
  console.log('restored', f, buf.length)
}
