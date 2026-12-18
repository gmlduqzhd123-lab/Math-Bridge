import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { serve } from '../scripts/preview.mjs'
import { setup, errors } from './support.mjs'
const local = process.env.SUDARI_SITE ? null : await serve()
const url = local?.url ?? process.env.SUDARI_SITE
async function check(type) {
  const browser = await type.launch()
  try {
    const g = await setup(browser, url, true, true, undefined, 'block')
    const { page, el, click, load, record, snap, size } = g
    page.setDefaultTimeout(12000)
    const tap = async (...actions) => {
      for (const a of actions) await click(a)
    }
    const solo = (id) => record(id, 'solo')
    await load()
    await size(390, 844)
    await tap('solo', 'world-1', 'open-04')
    assert.match(await page.locator('.vertical.rule').innerText(), /2씩 커져요/)
    await tap('menu', 'words-1', 'close')
    await page.reload()
    await el('map').waitFor()
    assert.match(await page.locator('.vertical.rule').innerText(), /2씩 증가/)
    await tap('menu', 'words-0', 'difficulty-2', 'close')
    assert.equal(await page.locator('.rack>*').count(), 9)
    await tap('tile-11', 'slot-1')
    await page.reload()
    await el('map').waitFor()
    assert.equal((await solo('04')).board[1], 11)
    await tap('map', 'open-04')
    assert.equal(await page.locator('[data-used="11"]').count(), 1)
    await tap('undo')
    assert.equal((await solo('04')).board[1], null)
    await tap('tile-3', 'slot-0', 'tile-4', 'slot-1', 'tile-5', 'slot-2', 'tile-2', 'slot-3')
    assert.match(await page.locator('.phone-brief').innerText(), /세로.*□/)
    await tap('tile-6')
    assert.equal((await solo('04')).board[4], null)
    await tap('slot-4', 'check')
    assert.deepEqual((await solo('04')).first, [3, 4, 5, 2, 6])
    await tap('map', 'worlds', 'world-4', 'open-48')
    const screens = [
      [320, 480],
      [320, 568],
      [320, 640],
      [360, 740],
      [375, 667],
      [390, 844],
      [412, 915],
      [540, 720],
      [600, 900],
      [744, 1133],
      [768, 1024],
      [820, 1180],
      [1024, 1366],
      [551, 320],
      [568, 320],
      [600, 380],
      [640, 360],
      [667, 375],
      [720, 400],
      [744, 400],
      [790, 390],
      [844, 390],
      [892, 412],
      [740, 580],
      [768, 600],
      [800, 600],
      [960, 600],
      [1024, 768],
      [1280, 800],
      [1366, 1024],
      [1536, 1024],
      [1900, 800],
    ]
    for (const [w, h] of screens) {
      await size(w, h)
      const issues = await page.evaluate(() => {
        const bad = []
        const rack = document.querySelector('.rack').getBoundingClientRect()
        for (const e of document.querySelectorAll('.scene button')) {
          const r = e.getBoundingClientRect()
          if (!r.width) continue
          if (
            !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) ||
            r.x < -0.5 ||
            r.right > innerWidth + 0.5 ||
            r.width < 47.9 ||
            r.height < 47.9 ||
            r.bottom > innerHeight + 1
          )
            bad.push([e.dataset.act, r.x, r.y, r.width, r.height])
          if (
            e.closest('.rack') &&
            (r.x < rack.x - 0.5 ||
              r.right > rack.right + 0.5 ||
              r.y < rack.y - 0.5 ||
              r.bottom > rack.bottom + 0.5)
          )
            bad.push([e.dataset.act, 'rack'])
        }
        return bad
      })
      assert.deepEqual(issues, [], w + 'x' + h + ' ' + JSON.stringify(issues))
      assert((await el('map').boundingBox()).y + 100 < (await el('undo').boundingBox()).y)
      if (w === 667 || (w === 768 && h === 1024)) await snap('nine-' + w + '-' + type.name())
    }
    await size(360, 800)
    await tap('menu', 'difficulty-1', 'close', 'map', 'open-43')
    await tap('tile-6', 'slot-0', 'tile-4', 'tile-1', 'tile-9')
    assert.match(await page.locator('.phone-brief').innerText(), /먼저 생각/)
    await snap('pause-' + type.name())
    await tap('check')
    const first = await solo('43')
    assert.deepEqual(first.first, [6, 3, 2, 9, 12])
    await tap('another-way', 'quiz-check')
    assert.match(await page.locator('.quiz-note').innerText(), /첫 풀이/)
    await tap('quiz-spot-3', 'quiz-value-18', 'quiz-check')
    assert.equal(await page.locator('dialog .changed-cell').innerText(), '18')
    assert.match(await page.locator('dialog').innerText(), /달라진 칸 · 위/)
    await snap('compare-43-' + type.name())
    if (type === chromium) await g.audit('다른 배치 비교')
    await tap('close')
    assert.deepEqual(await solo('43'), first)
    await tap('map', 'home', 'teacher')
    await page.selectOption('#jump', '43')
    await tap('example')
    assert.match(await page.locator('.answer-info').innerText(), /28가지[\s\S]*2가지/)
    await snap('examples-43-' + type.name())
    await tap('examples-1', 'examples-0', 'prompts')
    assert.match(await page.locator('dialog').innerText(), /예상 반응/)
    await tap('close')
    await page.selectOption('#jump', '48')
    await tap('note')
    assert.match(await page.locator('.answer-info').innerText(), /432가지/)
    await tap('close', 'exit')
    assert.deepEqual(await solo('43'), first)
    await g.close()
    console.log(
      'PASS',
      type.name(),
      url,
      '32 sizes, wording, extra tiles, manual last slot, undo, reload, nudges, 43 comparison and 48 teacher counts',
    )
  } finally {
    await browser.close()
  }
}
try {
  await check(chromium)
  if (process.argv.includes('--both')) await check(webkit)
  assert.deepEqual(errors, [])
} finally {
  local?.server.close()
}
