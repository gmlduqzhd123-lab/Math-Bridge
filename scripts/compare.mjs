import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 950 } })
  await page.goto(new URL('../evidence/index.html', import.meta.url).href)
  const missing = await page.evaluate(() =>
    Array.from(document.images)
      .filter((img) => !img.naturalWidth)
      .map((img) => img.src),
  )
  assert.deepEqual(missing, [])
  await page.locator('#pair').screenshot({ path: 'evidence/comparison.png' })
  // Capture a compact selection of actual game screens for the GitHub README.
  await page.evaluate(() => {
    const panels = document.createElement('div')
    panels.id = 'highlights'
    panels.style.cssText =
      'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;background:#0c3938;padding:12px;width:1440px'
    for (const key of [
      'atlas-complete',
      'play-15',
      'play-29',
      'play-45',
      'friends-crossing',
      'complete-album',
    ]) {
      const frame = document.querySelector('img[src="screens/' + key + '.png"]').cloneNode()
      frame.style.cssText = 'width:100%;height:auto'
      panels.append(frame)
    }
    document.body.prepend(panels)
  })
  await page.locator('#highlights').screenshot({ path: 'evidence/worlds.jpg', quality: 90 })
  await page.locator('#highlights').evaluate((el) => el.remove())
  console.log('PASS 갤러리 이미지', await page.locator('img').count())
} finally {
  await browser.close()
}
