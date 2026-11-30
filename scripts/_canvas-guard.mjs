import fs from 'node:fs'

// 棋盘卡片点击同样可能吃到"菜单关闭后的那一下"，一并加守卫
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('menuJustClosed')) {
    t = t.replace(
      `import { RailCardMenu`,
      `import { menuJustClosed, RailCardMenu`,
    )
    // 卡片单击打开对话处加守卫
    const anchor = '  const openSession = (sessionId: string): void => {'
    if (t.includes(anchor)) {
      t = t.replace(
        anchor,
        `  const openSession = (sessionId: string): void => {
    // A click that arrives right after the context menu closed belongs to the menu, not the card.
    if (menuJustClosed()) return`,
      )
      fs.writeFileSync(f, t, 'utf8')
      console.log('MapCanvas: openSession 加守卫')
    } else {
      console.log('MapCanvas: 未找到 openSession 锚点，跳过')
    }
  }
}
