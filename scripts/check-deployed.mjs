import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
const base = new URL(process.env.SUDARI_SITE)
if (base.protocol !== 'https:' || !base.pathname.endsWith('/'))
  throw Error('Expected the deployed HTTPS directory')
const dir = process.env.SUDARI_DIST || 'dist'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const files = readdirSync(dir, { recursive: true })
  .map((p) => p.replaceAll('\\', '/'))
  .filter((p) => statSync(dir + '/' + p).isFile())
async function verify(file) {
  const local = hash(readFileSync(dir + '/' + file))
  const target = new URL(file === 'index.html' ? './' : file, base)
  for (let n = 0; n < 6; n++) {
    try {
      const r = await fetch(target, { signal: AbortSignal.timeout(15000), cache: 'no-store' })
      if (r.status === 200 && hash(Buffer.from(await r.arrayBuffer())) === local) return
      if (n === 5) throw Error(file + ' HTTP ' + r.status + ' or SHA-256 mismatch')
    } catch (e) {
      if (n === 5) throw e
    }
    await delay(3500 * (n + 1))
  }
}
await verify('index.html')
for (let i = 0; i < files.length; i += 5) await Promise.all(files.slice(i, i + 5).map(verify))
console.log('PASS', base.href, 'HTTPS 200 and SHA-256', files.length, 'files')
