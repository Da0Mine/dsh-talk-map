import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `      }
      prevTops.current.clear()
      setDrag(null)
    }`
if (!t.includes(before)) throw new Error('remnant anchor not found')
t = t.replace(before, `      }
      setDrag(null)
    }`)
fs.writeFileSync(f, t, 'utf8')
console.log('remnant removed')
