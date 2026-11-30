import fs from 'node:fs'

// 测试钩子：?queue=1 时强制按宽侧栏渲染，让外侧队列能在离线 harness 里被验证
{
  const f = 'src/client/MapToggleButton.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('forceWideForTest')) {
    t = t.replace(
      `  const wide = props.wide`,
      `  // Offline harness hook: the host is the only thing that reports "wide", so ?queue=1 lets the
  // test page mount the sidebar queue and verify it (it cannot be reached otherwise).
  const forceWideForTest = typeof location !== 'undefined' && new URLSearchParams(location.search).has('queue')
  const wide = props.wide === true || forceWideForTest`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('测试钩子已加')
  }
}
