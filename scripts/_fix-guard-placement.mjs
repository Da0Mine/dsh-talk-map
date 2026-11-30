import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')

// 1) 修回被写坏的「查看更多」按钮
t = t.replace(
  [
    '                      onClick={() => {',
    '                  // The menu already acted on this gesture; do not also open/forget.',
    '                  if (menuJustClosed()) return setRecentLimit(current => current + RECENT_PAGE_SIZE) }}',
  ].join('\n'),
  '                      onClick={() => { setRecentLimit(current => current + RECENT_PAGE_SIZE) }}',
)

// 2) 卡片点击（含最近区）里，先拦掉"菜单刚关"的那一下
//    它会在 forget 之前插入守卫：菜单关闭后紧接着落下的 click 会把刚打的标记抹掉
t = t.replaceAll(
  '                    sessionActivity.forget(row.sessionId)',
  '                    // The menu closed on pointerdown; its click lands here. Do not wipe the mark.\n                    if (menuJustClosed()) return\n                    sessionActivity.forget(row.sessionId)',
)
t = t.replaceAll(
  '                    sessionActivity.forget(row.sessionId)\n',
  '                    if (menuJustClosed()) return\n                    sessionActivity.forget(row.sessionId)\n',
)
fs.writeFileSync(f, t, 'utf8')
console.log('守卫已重定位')
