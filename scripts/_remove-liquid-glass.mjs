import fs from 'node:fs'

// 1) StatusRail：彻底移除折射滤镜（改用纯色背景，不再安装 SVG displacement filter）
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(`import { installLiquidGlass } from './liquid-glass.ts'\n`, '')
  const start = t.indexOf('  // Real refraction on the panel:')
  const end = t.indexOf('  /** Shared order stores SESSION ids')
  if (start < 0 || end < 0) throw new Error('liquid glass block not found')
  t = t.slice(0, start) + `  // The panel is a plain solid surface on purpose: the SVG displacement filter that used to sit
  // here ("liquid glass") cost a full backdrop pass every frame for an effect that was hard to see.
` + '\n' + t.slice(end)
  fs.writeFileSync(f, t, 'utf8')
  console.log('StatusRail: 折射滤镜已移除')
}
