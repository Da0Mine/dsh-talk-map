import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
t = t.replace(`import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'`, `import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'`)
fs.writeFileSync(f, t, 'utf8')
console.log('import cleaned')
