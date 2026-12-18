import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const vite = await createServer({ server: { host: '127.0.0.1', port: 5195, watch: null } })
await vite.listen()
const b = await chromium.launch()
try {
  const page = await b.newPage({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4000)
  // Development dependencies may be bundled on the first navigation.
  page.setDefaultNavigationTimeout(30000)
  page.on('pageerror', console.error)
  await page.goto(vite.resolvedUrls.local[0])
  await page.waitForSelector('.home')
  const tap = (a) =>
    page
      .locator('[data-act="' + a + '"]')
      .first()
      .tap()
  const snap = async (n) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'evidence/screens/extra-' + n + '.png', fullPage: true })
  }
  const size = (width, height) => page.setViewportSize({ width, height })
  await tap('pair')
  await tap('world-1')
  await tap('open-11')
  for (const [v, i] of [
    [2, 0],
    [6, 1],
    [4, 2],
    [3, 3],
    [9, 4],
  ]) {
    await tap('tile-' + v)
    await tap('slot-' + i)
  }
  await tap('check')
  await page.locator('.replay summary').tap()
  await tap('retry')
  await tap('menu')
  await tap('home')
  await page.waitForSelector('.home')
  await size(360, 800)
  await snap('resume')
  await tap('resume-pair-11')
  await snap('retry')
  await size(768, 1024)
  await snap('portrait')
  await tap('menu')
  await tap('home')
  await page.waitForSelector('.home')
  await snap('home-port')
  await size(1280, 800)
  await tap('teacher')
  await page.selectOption('#jump', '08')
  await tap('zoom')
  await snap('zoom')
  await size(360, 800)
  await snap('demo')
  assert((await page.locator('#jump').inputValue()) === '08')
  console.log('PASS Vite 개발 서버, 11번 재도전, 교사 미션 선택')
} finally {
  await b.close()
  await vite.close()
}
