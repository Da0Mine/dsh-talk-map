import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')
const before = "const profileDir = path.join(os.tmpdir(), 'talkmap-edge-profile')"
if (!t.includes(before)) throw new Error('profileDir line missing')
t = t.replace(before, "// One profile per run: a leftover headless Edge from an earlier run cannot lock this path.\nconst profileDir = path.join(os.tmpdir(), `talkmap-edge-profile-${process.pid}`)")
fs.writeFileSync(f, t, 'utf8')
console.log('probe profile 改为按 pid 唯一')
