import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
export async function serve(port = 0, prefix = '/Math-Bridge/') {
  const types = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.html': 'text/html; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
    '.jpg': 'image/jpeg',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
  }
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    const file = path.slice(prefix.length) || 'index.html'
    if (
      path.startsWith(prefix) &&
      /^[a-zA-Z0-9._/-]+$/.test(file) &&
      !file.includes('..') &&
      !file.startsWith('/')
    ) {
      try {
        const bytes = await readFile(new URL('../dist/' + file, import.meta.url))
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain' })
        res.end(bytes)
        return
      } catch {}
    }
    res.writeHead(404)
    res.end('Not found')
  })
  await new Promise((ready, reject) => server.once('error', reject).listen(port, '127.0.0.1', ready))
  return { url: 'http://127.0.0.1:' + server.address().port + prefix, server }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve(Number(process.env.PORT || 4173))
  console.log('수다리 미리보기  ' + url)
}
