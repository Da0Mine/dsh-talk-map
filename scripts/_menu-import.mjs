import fs from 'node:fs'
const f = 'src/client/rail-menu.tsx'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('useSyncExternalStore')) {
  t = t.replace(
    `import { useEffect, useRef, useState } from 'react'`,
    `import { useEffect, useRef, useState, useSyncExternalStore } from 'react'`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('import 已补')
}
