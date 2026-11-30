import fs from 'node:fs'

// 1) SidebarQueue：去掉「调试」按钮与面板渲染
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(`import { DebugPanel } from './DebugPanel.tsx'\n`, '')
  t = t.replace(`  const [debugOpen, setDebugOpen] = useState(false)\n`, '')
  // 按钮
  t = t.replace(/\n {8}<button\n {10}type="button"\n {10}onClick=\{\(\) => \{ setDebugOpen\(open => !open\) \}\}[\s\S]*?调试\n {8}<\/button>/, '')
  // 面板块
  t = t.replace(/\n {6}\{debugOpen\n[\s\S]*?: null\}/, '')
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 调试 UI 已移除')
}

// 2) DebugPanel 文件不再被引用，移入回收区
{
  const f = 'src/client/DebugPanel.tsx'
  if (fs.existsSync(f)) {
    fs.renameSync(f, f + '.removed')
    console.log('DebugPanel 已改名待清理')
  }
}
