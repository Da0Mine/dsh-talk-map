import fs from 'node:fs'

// 1) 删诊断行（外侧）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const start = t.indexOf("      <div style={{ fontSize: 9, opacity: 0.55")
  const end = t.indexOf('</div>', t.indexOf('})()}', start)) 
  if (start >= 0 && end >= 0) {
    t = t.slice(0, start) + t.slice(end + '</div>'.length + 1)
    fs.writeFileSync(f, t, 'utf8')
    console.log('外侧：诊断行已删')
  }
}

// 2) 删「查看中」标记（外侧队列行 + 最近行）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(/\s*\{activeSession !== undefined && row\.sessionId === activeSession\s*\n\s*\? <span className=\{styles\['statusRailViewing'\]\}>\{t\('statusRail\.viewing'\)\}<\/span>\s*\n\s*: null\}/g, '')
  t = t.replace(/\s*\{\/\* recentViewingChip \*\/\}/g, '')
  fs.writeFileSync(f, t, 'utf8')
  console.log('外侧：查看中标记已删')
}

// 3) 删「查看中」标记（内侧）
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(/\s*\{props\.currentSessionId !== undefined && entry\.sessionId === props\.currentSessionId\s*\n\s*\? <span className=\{styles\['statusRailViewing'\]\}>\{t\('statusRail\.viewing'\)\}<\/span>\s*\n\s*: null\}/g, '')
  fs.writeFileSync(f, t, 'utf8')
  console.log('内侧：查看中标记已删')
}

// 4) 删 i18n 与 CSS
{
  const f = 'src/client/i18n.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(/\n\s*'statusRail\.viewing': '[^']*',/g, '')
  fs.writeFileSync(f, t, 'utf8')
  const c = 'src/client/talk-map.module.css'
  let s = fs.readFileSync(c, 'utf8')
  const start = s.indexOf('/* 「查看中」')
  if (start >= 0) {
    const classAt = s.indexOf('.statusRailViewing {', start)
    const close = s.indexOf('}', classAt)
    s = s.slice(0, start) + s.slice(close + 2)
    fs.writeFileSync(c, s, 'utf8')
  }
  console.log('i18n / CSS 已清')
}
