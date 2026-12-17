import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
const worker = readFileSync('public/sw.js', 'utf8')
const hash = createHash('sha256').update(worker)
const files = readdirSync('dist', { recursive: true })
  .map((p) => p.replaceAll('\\', '/'))
  .sort()
  .filter((p) => p !== 'sw.js' && statSync('dist/' + p).isFile())
for (const p of files) hash.update(p).update(readFileSync('dist/' + p))
const version = hash.digest('hex').slice(0, 16)
const core = files.filter(
  (p) => !p.match(/\.(mp3|wav|jpg|txt)$/) && (!p.endsWith('.webp') || p.match(/\/(forest|otter)-/)),
)
const rest = files.filter((p) => !core.includes(p) && !p.match(/\.(jpg|txt)$/))
if (
  !worker.includes('/*MANIFEST*/null') ||
  !core.includes('index.html') ||
  !core.some((p) => p.endsWith('.js')) ||
  !core.some((p) => p.endsWith('.css'))
)
  throw Error('offline manifest')
writeFileSync('dist/sw.js', worker.replace('/*MANIFEST*/null', JSON.stringify({ version, core, rest })))
console.log('offline', version, core.length, rest.length)
