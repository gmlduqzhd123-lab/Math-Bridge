import { chromium, webkit } from 'playwright'
import { serve } from '../scripts/preview.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'

// Sample rendered backgrounds instead of assuming a single colour behind artwork, gradients and translucent overlays.
async function sample(page) {
  const boxes = await page.evaluate(async () => {
    await document.fonts.ready
    const root = document.querySelector('dialog[open],.yq-card,.ysi-card') || document.querySelector('#app')
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const output = []
    while (walker.nextNode()) {
      const node = walker.currentNode,
        text = node.nodeValue.trim(),
        el = node.parentElement
      if (!text || el.closest('svg,script,option,style,.sr,[hidden]')) continue
      // A text range can have geometry inside closed details even when only the summary is painted.
      const closed = el.closest('details:not([open])')
      if (closed && !closed.querySelector(':scope > summary')?.contains(el)) continue
      const s = getComputedStyle(el)
      if (s.visibility !== 'visible') continue
      const range = new Range()
      range.selectNodeContents(node)
      const color = s.color.match(/[\d.]+/g)?.map(Number)
      if (!color) continue
      let alpha = color[3] ?? 1
      for (let a = el; a; a = a.parentElement) alpha *= Number(getComputedStyle(a).opacity)
      if (alpha === 0) continue
      for (const r of range.getClientRects()) {
        const x = r.x + r.width / 2,
          y = r.y + r.height / 2
        if (!r.width || !r.height || x < 0 || x > innerWidth || y < 0 || y > innerHeight) continue
        const modal = el.closest('dialog,.yq-card,.ysi-card,.result-body')
        if (modal) {
          const top = modal.getBoundingClientRect().top + modal.clientTop
          if (r.y < top || r.bottom > top + modal.clientHeight) continue
        }
        const name = el.dataset.act || el.className || el.parentElement.className || el.tagName
        output.push({
          r: [r.x, r.y, r.width, r.height],
          color: color.slice(0, 3),
          alpha,
          text: text.slice(0, 24),
          name: String(name),
          size: parseFloat(s.fontSize),
        })
      }
    }
    return output
  })
  const png = await page.screenshot({
    scale: 'css',
    style:
      'body *{-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke:0!important;caret-color:transparent!important}',
  })
  return page.evaluate(
    async ({ boxes, png }) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + png
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const data = ctx.getImageData(0, 0, c.width, c.height).data
      function light(rgb) {
        const linear = rgb.map((v) => (v <= 10.31475 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4))
        return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
      }
      for (const box of boxes) {
        const [x, y, w, h] = box.r,
          values = []
        for (const u of [0.17, 0.33, 0.5, 0.67, 0.83])
          for (const v of [0.35, 0.5, 0.65]) {
            const xi = Math.floor(x + w * u),
              yi = Math.floor(y + h * v)
            if (xi < 0 || xi >= c.width || yi < 0 || yi >= c.height) continue
            const p = (yi * c.width + xi) * 4,
              bg = [data[p], data[p + 1], data[p + 2]]
            const fg = box.color.map((k, i) => k * box.alpha + bg[i] * (1 - box.alpha))
            const a = light(bg),
              b = light(fg)
            values.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))
          }
        // Ignore isolated edge/border pixels. Flag a low-contrast portion of the text.
        values.sort((a, b) => a - b)
        box.contrast = Number(values[Math.floor(values.length * 0.15)]?.toFixed(2))
        box.low = box.contrast < (box.size >= 24 ? 3 : 4.5)
      }
      return boxes
    },
    { boxes, png: png.toString('base64') },
  )
}
const folder = 'evidence/screens/readability'
mkdirSync(folder, { recursive: true })
const live = process.env.SUDARI_SITE
const { url, server } = live ? { url: live } : await serve()
const all = []
async function tour(type, width, height) {
  const browser = await type.launch()
  const tag = type.name() + '-' + width + 'x' + height
  try {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
      colorScheme: type === webkit ? 'dark' : 'light',
    })
    page.setDefaultTimeout(7000)
    const click = async (a) => {
      const target = page.locator('[data-act="' + a + '"]').first()
      await target.waitFor({ state: 'attached' })
      const group = target.locator('xpath=ancestor::details[not(@open)]/summary')
      if (await group.count()) await group.first().tap()
      await target.tap()
      if (a === 'map') await page.locator('.trail').waitFor()
      if (a === 'home') await page.locator('.home').waitFor()
      if (a === 'worlds') await page.locator('.atlas').waitFor()
    }
    const check = async (name, bottom = false) => {
      if (bottom)
        await page.evaluate(() => {
          const e =
            document.querySelector('dialog[open],.yq-card,.ysi-card,.result-body') ||
            document.scrollingElement
          e.scrollTop = e.scrollHeight
        })
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
      })
      await page.screenshot({ path: folder + '/' + tag + '-' + name + '.png', scale: 'css' })
      const boxes = await sample(page)
      assert(boxes.length, name)
      all.push({ tag, name, boxes })
      return boxes
    }
    await page.goto(url)
    await page.waitForSelector('.home')
    await check('home')
    await check('footer', true)
    await click('today')
    await check('today')
    await click('close')
    for (const [name, open, close] of [
      ['qr', '[data-qr]', '.yq-close'],
      ['install', '[data-ys-install]', '[data-ysi-close]'],
    ]) {
      if (name === 'install' && (await page.evaluate(() => window.YSInstall.canPrompt()))) continue
      if (!(await page.locator(open).isVisible())) await page.locator('.access summary').tap()
      await page.locator(open).tap()
      await page.locator(close).waitFor()
      await page.evaluate(async () => {
        const card = document.querySelector('.yq-card,.ysi-card')
        await Promise.all(card.getAnimations({ subtree: true }).map((a) => a.finished))
        card.scrollTop = 0
      })
      await check(name)
      await check(name + '-end', true)
      await page.locator(close).tap()
    }
    if (await page.locator('.access[open]').count()) await page.locator('.access summary').tap()
    await click('settings')
    await check('settings')
    await check('settings-end', true)
    await click('close')
    await click('help')
    await check('help')
    await check('help-end', true)
    await click('close')
    await click('pair')
    await check('atlas')
    await click('journal')
    await check('album')
    await check('badges', true)
    await click('close')
    for (let i = 1; i <= 5; i++) {
      await click('world-' + i)
      await check('world-' + i)
      await check('trail-' + i, true)
      // Simulate missing button gradients. Text and progress need solid backing on their own.
      const flat = await page.addStyleTag({
        content: '.trail .stop {background-image:none!important;background-color:transparent!important}',
      })
      const rows = await check('flat-trail-' + i, true)
      assert(rows.length && rows.every((b) => !b.low), tag + ' world ' + i + ' unpainted card')
      await flat.evaluate((el) => el.remove())
      const id = ['04', '15', '29', '45', '60'][i - 1]
      if (i === 1) await click('secret-map')
      await click('open-' + id)
      await check('play-' + id)
      if (i === 1) {
        await click('read-horizontal')
        await check('listen')
        await click('hint')
        await check('hint')
        await click('hint-next')
        await check('hint2')
        await click('hint')
        await check('two-options')
        await click('close')
        await click('check')
        await check('empty')
        await page.evaluate(() => {
          const act = (a) => document.querySelector('[data-act="' + a + '"]').click()
          for (const [i, v] of [3, 4, 5, 2, 7].entries()) {
            act('tile-' + v)
            if (document.querySelector('.cell.pos' + i).dataset.value !== String(v)) act('slot-' + i)
          }
          act('check')
        })
        await check('feedback')
        await click('slot-0')
        await click('slot-1')
        assert.equal(await page.locator('.kept-line').count(), 3)
        await check('kept-line')
        await click('undo')
        await click('slot-4')
        await click('tile-6')
        assert.equal(await page.locator('.pos4 span').innerText(), '6')
        await click('check')
        await check('win')
        await check('actions', true)
        await click('study-menu')
        await check('study')
        await click('study-predict')
        await check('prediction')
        await click('study-predict-0')
        await check('prediction-proof')
        await click('close')
        await click('study-menu')
        await click('study-detect')
        await check('detective')
        await click('close')
        await click('study-menu')
        await click('study-first')
        await check('split-clue')
        await click('close')
        await click('study-menu')
        await click('study-exit')
        await check('exit-question')
        await click('close')
        await page.locator('.replay summary').tap()
        await check('replay', true)
        await click('center-pick')
        await check('center-choice')
        await click('center-play-3')
        await check('center-play')
        await click('close')
        await click('quiz-start')
        await check('quiz-hide')
        await click('quiz-spot-0')
        await click('quiz-spot-2')
        await click('quiz-pass')
        await check('quiz-play')
        await click('quiz-value-5')
        await click('quiz-spot-0')
        await click('quiz-value-3')
        await click('quiz-check')
        await check('quiz-win')
        await click('close')
        await click('retry')
        await check('retry')
        await page.evaluate(() => {
          const act = (a) => document.querySelector('[data-act="' + a + '"]').click()
          for (const [i, v] of [2, 3, 7, 1, 5].entries()) {
            const src = [...document.querySelectorAll('.cell span')].findIndex((e) => e.textContent == v)
            if (src === i) continue
            act(src < 0 ? 'tile-' + v : 'slot-' + src)
            act('slot-' + i)
          }
          act('check')
        })
        await check('compare')
        await click('compare')
        await check('explain', true)
        const prompt = page.locator('.talk-tip')
        await prompt.locator('summary').tap()
        await prompt.locator('.pair-talk').evaluate((el) => el.scrollIntoView({ block: 'center' }))
        const visible = await check('pair-discussion')
        assert(
          visible.some((box) => box.name === 'pair-talk'),
          tag + ' discussion not measured',
        )
        await prompt.locator('summary').tap()
      }
      await click('map')
      if (i === 1) await click('secret-map')
      await click('worlds')
    }
    await click('home')
    await check('resume')
    await click('activity')
    await check('records')
    await click('files')
    await check('files')
    await click('close')
    await click('home')
    await click('teacher')
    await check('teacher')
    await click('teach')
    await check('workshop')
    await check('workshop-end', true)
    await click('course-edit')
    await click('course-add')
    await check('course')
    await click('close')
    // In addition to the five representative boards, cover every sign, rule and rack in both orientations.
    if ((width === 360 && height === 800) || width === 844) {
      for (let i = 1; i <= 60; i++) {
        if ([4, 15, 29, 45, 60].includes(i)) continue
        const id = String(i).padStart(2, '0')
        await page.goto(url + '#play/pair/' + id)
        await page
          .locator('.scene .sign')
          .filter({ hasText: id + ' ' })
          .waitFor()
        await check('play-' + id)
      }
    }
  } finally {
    await browser.close()
  }
}
try {
  for (const [w, h] of [
    [360, 800],
    [844, 390],
    [320, 568],
    [360, 585],
    [320, 640],
    [390, 844],
    [667, 375],
    [768, 1024],
  ]) {
    if (process.argv.length > 2 && !process.argv.includes(String(w))) continue
    await Promise.all([chromium, webkit].map((t) => tour(t, w, h)))
  }
} finally {
  server?.close()
  const report = all.flatMap(({ tag, name, boxes }) =>
    boxes.filter((b) => b.low).map((b) => ({ tag, screen: name, ...b })),
  )
  const groups = new Map()
  for (const r of report) {
    const id = r.name.split(' ')[0].replace(/-\d+$/, '')
    if (!groups.has(id) || groups.get(id).contrast > r.contrast) groups.set(id, r)
  }
  const suffix = process.argv.length > 2 ? '-' + process.argv.slice(2).map(Number).join('-') : ''
  writeFileSync(folder + '/metrics' + suffix + '.json', JSON.stringify(all))
  console.log(
    'Screens',
    all.length,
    'text runs',
    all.reduce((n, s) => n + s.boxes.length, 0),
    'low',
    report.length,
  )
  for (const [id, r] of groups) console.log(id, r.tag, r.screen, r.contrast, r.text)
  if (report.length) process.exitCode = 1
}
