import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')

// 标签
t = t.replace("check('右键菜单含置顶/标为未读/归档/删除/批量',", "check('右键菜单含置顶/标为待查看/归档/删除/批量',")
t = t.replace("['置顶', '标为未读', '归档', '删除会话', '批量操作']", "['置顶', '标为待查看', '归档', '删除会话', '批量操作']")
t = t.replace("// Reading order: 置顶 → 标为未读 → 重命名 → 查看摘要.", "// Reading order: 置顶 → 标为待查看 → 重命名 → 查看摘要.")
t = t.replace("check('菜单顺序是 置顶 → 标为未读 → 重命名 → 查看摘要',", "check('菜单顺序是 置顶 → 标为待查看 → 重命名 → 查看摘要',")
t = t.replace("order('置顶') < order('标为未读')", "order('置顶') < order('标为待查看')")
t = t.replace("order('标为未读') < order('重命名')", "order('标为待查看') < order('重命名')")

// 行为：先标为待查看（选一张还没待查看的卡），再标为已读
const start = t.indexOf('  const unreadPoint = await page.evaluate(() => {')
const end = t.indexOf('  // ---- 12. single click opens the conversation', start)
if (start < 0 || end < 0) throw new Error('probe block not found')
const block = `  // ---- 11b. 标为待查看 / 标为已读（同一菜单项，按当前状态切换方向） ----
  const unreadPoint = await page.evaluate(() => {
    const state = window.__harness.state()
    const entry = [...document.querySelectorAll('.react-flow__node')]
      .map(el => ({
        id: el.getAttribute('data-id'),
        r: el.getBoundingClientRect(),
        chip: el.querySelector('[data-talkmap-chip]')?.getAttribute('data-talkmap-chip') ?? null,
      }))
      .filter(item => state.cards[item.id] !== undefined && item.r.width > 10 && item.chip !== 'done')
      .sort((a, b) => (a.r.y - b.r.y) || (a.r.x - b.r.x))[0]
    return entry === undefined
      ? null
      : { sessionId: state.cards[entry.id].sessionId, x: entry.r.x + 40, y: entry.r.y + 12 }
  })
  const readChip = async (sessionId) => page.evaluate((id) => {
    const chip = document.querySelector('[data-talkmap-session="' + id + '"] [data-talkmap-chip]')
    return chip === null ? null : { kind: chip.getAttribute('data-talkmap-chip'), text: chip.textContent.trim() }
  }, sessionId)

  let afterMark = null
  let afterRead = null
  if (unreadPoint !== null) {
    await page.mouse.click(unreadPoint.x, unreadPoint.y, { button: 'right' })
    await page.waitForTimeout(350)
    await clickMenuItem('标为待查看')
    await page.waitForTimeout(600)
    afterMark = await readChip(unreadPoint.sessionId)
    await page.mouse.click(unreadPoint.x, unreadPoint.y, { button: 'right' })
    await page.waitForTimeout(350)
    await clickMenuItem('标为已读')
    await page.waitForTimeout(600)
    afterRead = await readChip(unreadPoint.sessionId)
  }
  check('右键「标为待查看」→ 卡片变成待查看（绿）',
    afterMark?.kind === 'done' && afterMark.text === '待查看',
    \`\${JSON.stringify(afterMark)} for \${unreadPoint === null ? 'none' : unreadPoint.sessionId}\`)
  check('右键「标为已读」→ 待查看消失',
    afterRead === null || afterRead.kind !== 'done',
    \`\${JSON.stringify(afterRead)}\`)

`
t = t.slice(0, start) + block + t.slice(end)
fs.writeFileSync(f, t, 'utf8')
console.log('probe: 11b 改为双向用例')
