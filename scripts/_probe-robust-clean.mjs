import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('function clearProfileDir')) {
  const anchor = 'fs.rmSync(profileDir, { recursive: true, force: true })'
  if (!t.includes(anchor)) throw new Error('anchor missing')
  t = t.replace(
    anchor,
    `// A previous run's headless Edge can still hold files in this profile; kill only processes whose
// command line points at OUR profile (never the user's Edge), then remove with retries.
function clearProfileDir(dir) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      fs.rmSync(dir, { recursive: true, force: true })
      return
    } catch (error) {
      try {
        const out = execFileSync('powershell.exe', ['-NoProfile', '-Command',
          "Get-CimInstance Win32_Process -Filter \\"Name = 'msedge.exe'\\" | Where-Object { $_.CommandLine -like '*talkmap-edge-profile*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }",
        ], { stdio: 'ignore', timeout: 15000 })
        void out
      } catch { /* best effort */ }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400 * (attempt + 1))
      if (attempt === 5) throw error
    }
  }
}
clearProfileDir(profileDir)`,
  )
  if (!/execFileSync/.test(t)) {
    t = t.replace(/^import \{ spawn \} from 'node:child_process'/m, `import { spawn, execFileSync } from 'node:child_process'`)
    if (!/execFileSync/.test(t)) {
      t = t.replace(/^import ([^\n]+) from 'node:child_process'/m, (m) => `${m}\nimport { execFileSync } from 'node:child_process'`)
    }
  }
}
fs.writeFileSync(f, t, 'utf8')
console.log('probe 清理逻辑已加固')
