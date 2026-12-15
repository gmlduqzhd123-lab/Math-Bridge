// Start npm run preview first. Only the local Pages-style subdirectory may be used here.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync, readFileSync, readdirSync } from 'node:fs'
const url = 'http://127.0.0.1:' + Number(process.env.PORT || 4173) + '/Math-Bridge/'
const b = await chromium.launch()
try {
  const p = await b.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true })
  p.setDefaultTimeout(5000)
  const visited = new Set(),
    errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure()?.errorText))
  p.on('response', (res) => {
    visited.add(res.url().split('#')[0])
    if (!res.ok() || !res.url().startsWith(url)) errors.push(res.url())
  })
  await p.goto(url)
  const tap = (act) =>
    p
      .locator('[data-act="' + act + '"]')
      .first()
      .tap()
  // Wait for each new scene before reloading or changing the responsive image source.
  const loaded = (selector) =>
    p.waitForFunction((sel) => document.querySelector(sel)?.naturalWidth > 0, selector)
  await tap('pair')
  await loaded('.atlas picture img')
  await p.reload()
  await p.waitForSelector('.atlas picture')
  await p.waitForLoadState('networkidle')
  await tap('world-1')
  await tap('open-04')
  await tap('tile-4')
  await tap('slot-1')
  await p.reload()
  await p.waitForSelector('.board')
  assert.equal(await p.locator('.pos1 span').innerText(), '4')
  await tap('hint')
  await tap('hint-next')
  await tap('close')
  await tap('map')
  await tap('worlds')
  await loaded('.atlas picture img')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForLoadState('networkidle')
  await p.waitForFunction(() =>
    document.querySelector('.atlas picture img')?.currentSrc.includes('/portrait-'),
  )
  await tap('journal')
  await p.waitForFunction(
    () =>
      document.querySelectorAll('.postcard img').length === 5 &&
      [...document.querySelectorAll('.postcard img')].every((img) => img.naturalWidth > 0),
  )
  await tap('close')
  await tap('world-5')
  await tap('open-60')
  await loaded('.scene .forest')
  await p.reload()
  await p.waitForSelector('.board')
  await p.waitForLoadState('networkidle')
  assert(
    await p.evaluate(() =>
      ['.forest', '.otter img'].every((sel) => document.querySelector(sel).naturalWidth > 0),
    ),
  )
  assert.equal(await p.locator('.sign').innerText(), '60 별빛 대교')
  assert.deepEqual(errors, [])
  const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((entry) =>
    entry.isFile(),
  )
  const voices = files.filter((file) => /^[hv]-[A-Z]\d*-.*\.mp3$/.test(file.name))
  assert.equal(voices.length, 73)
  assert(![...visited].some((path) => path.endsWith('.mp3')), '음소거 상태에서 음원을 미리 요청함')
  await p.evaluate(
    async (paths) => {
      const ctx = new OfflineAudioContext(1, 1, 22050)
      for (const path of paths) {
        const data = await (await fetch(path)).arrayBuffer()
        const decoded = await ctx.decodeAudioData(data)
        if (decoded.duration < 1 || !decoded.getChannelData(0).some((x) => Math.abs(x) > 0.02))
          throw Error('재생할 수 없는 안내 음원 ' + path)
      }
    },
    voices.map((file) => url + 'assets/' + file.name),
  )
  assert.deepEqual(errors, [])
  for (const file of files) {
    const name = (file.parentPath + '/' + file.name).replaceAll('\\', '/').replace(/^dist\//, '')
    const response = await fetch(url + (name === 'index.html' ? '' : name))
    assert.equal(response.status, 200, name)
    if (name.endsWith('.mp3')) assert.equal(response.headers.get('content-type'), 'audio/mpeg')
    if (name.endsWith('.wav')) assert.equal(response.headers.get('content-type'), 'audio/wav')
    if (name.endsWith('.webp')) assert.equal(response.headers.get('content-type'), 'image/webp')
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), readFileSync('dist/' + name), name)
  }
  const report =
    [
      ...[...visited].sort(),
      'PASS 1024×768 및 390×844 · 세계 지도 가로·세로, 04번 복원과 힌트 2단계, 앨범 5개 풍경, 60번 새로고침과 원화, 경로 오류 0',
      'PASS 음소거 중 음원 요청 없음, 한국어 규칙 음원 73종 디코딩과 소리 신호 확인',
      'PASS 배포 파일 ' + files.length + '개와 로컬 HTTP 응답 바이트 일치, MP3·WAV·WebP 형식 확인',
    ].join('\n') + '\n'
  writeFileSync('evidence/pages-local.txt', report)
  console.log(report)
} finally {
  await b.close()
}
