import { chromium } from 'playwright'
import { serve } from '../scripts/preview.mjs'
import { setup, errors, data } from './support.mjs'
import { campaign } from '../src/catalog.ts'
import { exampleBoard } from '../src/rules.ts'
import { variations } from '../src/journey.ts'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { list } = campaign(
  { version: 1, missions: data },
  JSON.parse(readFileSync('sudari-spec/data/teaching.json', 'utf8')),
)
const { server, url } = await serve()
const browser = await chromium.launch()
try {
  const nudges = await setup(browser, url, true, true)
  await nudges.load()
  await nudges.size(360, 800)
  await nudges.page.clock.install()
  for (const a of ['solo', 'world-1', 'open-04']) await nudges.click(a)
  await nudges.page.clock.fastForward(10100)
  assert.match(await nudges.page.locator('.phone-brief').innerText(), /가운데 수부터/)
  assert.equal(await nudges.page.locator('.pos1.start-space').count(), 1)
  assert.equal((await nudges.record('04', 'solo')).checks, 0)
  for (const a of ['menu', 'difficulty-0', 'close']) await nudges.click(a)
  assert.equal(await nudges.page.locator('.start-space').count(), 0)
  await nudges.page.clock.fastForward(10400)
  assert.match(await nudges.page.locator('.task-note').innerText(), /빛나는 가로줄부터/)
  assert.equal(await nudges.page.locator('.pos2.start-space.vacant.focus-row').count(), 1)
  assert.equal(await nudges.page.locator('.otter .watch-fish').count(), 0)
  assert.equal((await nudges.record('04', 'solo')).checks, 0)
  await nudges.layout('쉬움 10초 도움', true)
  for (const a of ['menu', 'difficulty-2', 'close']) await nudges.click(a)
  await nudges.page.clock.fastForward(11000)
  assert.equal(await nudges.page.locator('.chat').count(), 0)
  await nudges.close()
  console.log('PASS 난이도별 10초 자동 안내, 수동 판정 보존')
  const g = await setup(browser, url, true, true)
  const { page, load, click, solve, record } = g
  await load()
  await click('solo')
  await click('world-1')
  await click('open-01')
  const act = async (a) =>
    page.evaluate((action) => document.querySelector('[data-act="' + action + '"]').click(), a)
  let passed = 0
  for (const m of list) {
    if (m.id !== '01') {
      await page.evaluate((id) => {
        location.hash = 'play/solo/' + id
      }, m.id)
      await page.waitForFunction((id) => document.querySelector('.sign')?.innerText.startsWith(id), m.id)
    }
    const orig = exampleBoard(m)
    await solve(orig)
    assert.deepEqual((await record(m.id, 'solo')).first, orig)
    for (const [index, task] of variations(m).entries()) {
      await act('practice')
      await act('hint')
      await act('hint-next')
      await act('hint-prev')
      await act('close')
      await solve(exampleBoard(task))
      const p = await record(m.id, 'solo')
      assert.equal(p.phase, 'practiceResult', m.id + '/' + index)
      assert.equal(p.variant, index)
      assert.equal(p.checks, 1)
      assert.equal(p.maxHint, 0)
      assert.deepEqual(p.first, orig)
      assert.equal(p.second, null)
      passed++
    }
    // A seventh replay wraps to the first variant. Return to the scored board.
    await act('practice')
    assert.equal((await record(m.id, 'solo')).variant, 0)
    await act('menu')
    await act('original')
    assert.deepEqual((await record(m.id, 'solo')).board, orig)
    if (+m.id % 12 === 0) {
      await page.reload()
      await page.waitForSelector('.result')
      assert.equal(Object.keys((await g.state()).recordsByMode.solo).length, +m.id)
      console.log('PASS', m.id, 'missions,', passed, 'practice rounds')
    }
  }
  await g.close()
  assert.deepEqual(errors, [])
  console.log('PASS all 360 Chromium practice solutions, hint backtracking, 60 rotations and original boards')
} finally {
  await browser.close()
  server.close()
}
