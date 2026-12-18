import assert from 'node:assert/strict'
import { setup } from './support.mjs'

export async function mapBack(browser, url, engine = 'chromium') {
  const g = await setup(browser, url, true, true)
  const { page, click, el, size, load, place, record, snap } = g
  const on = async (selector) => page.locator(selector).first().waitFor()
  async function stepBack(to) {
    await page.goBack()
    await on(to)
  }
  const play = '#play/solo/08'
  try {
    await load()
    await size(380, 742)
    await click('solo')
    await click('world-1')
    await click('open-01')
    await place(4, 4)
    await click('check')
    await click('next')
    await on('.board')
    await click('map')
    await on('.trail')
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    const cards = page.locator('.trail .stop')
    assert.equal(await cards.count(), 12)
    assert.equal(await page.locator('.stop.done').count(), 1)
    assert.equal(await page.locator('.stop.current strong').innerText(), '02')
    const transparent = await cards.evaluateAll((nodes) =>
      nodes
        .flatMap((node) => [node, ...node.querySelectorAll(':scope > span,:scope > small')])
        .filter((el) => {
          const s = getComputedStyle(el)
          return !s.backgroundColor.startsWith('rgb(') || s.backgroundBlendMode !== 'normal'
        })
        .map((el) => el.textContent),
    )
    assert.deepEqual(transparent, [])
    assert.equal(await page.locator('.pathway g[clip-path]').count(), 11)
    await snap('solid-map-' + engine)
    await click('open-08')
    await on('.board')
    assert.equal(page.url(), url + play)
    assert.equal(await el('map').innerText(), '지도')
    assert.equal(await el('undo').innerText(), '무르기')
    assert((await el('map').boundingBox()).y < (await el('undo').boundingBox()).y - 300)
    await snap('back-08-' + engine)
    await click('map')
    await on('.trail')
    await stepBack('.atlas')
    await stepBack('.home')
    await page.goForward()
    await on('.atlas')
    await page.goForward()
    await on('.trail')
    await click('open-08')
    await click('undo')
    assert.match(await page.locator('.toast').innerText(), /아직 놓은 숫자/)
    await click('tile-6')
    await click('undo')
    assert.equal(await page.locator('.selected').count(), 0)
    await place(6, 1)
    await click('undo')
    assert.equal((await record('08', 'solo')).board[1], null)
    await place(6, 1)
    await page.reload()
    await on('.board')
    await stepBack('.trail')
    await click('open-08')
    assert.equal((await record('08', 'solo')).board[1], 6)
    await click('hint')
    await click('map')
    await on('.trail')
    await click('worlds')
    await on('.atlas')
    await stepBack('.home')
    await click('resume-solo-08')
    await on('.board')
    await stepBack('.trail')
    await stepBack('.atlas')
    await stepBack('.home')
    const direct = await page.context().newPage()
    try {
      await direct.goto(url + '#play/pair/15')
      await direct.waitForSelector('.board')
      await direct.goBack()
      await direct.waitForSelector('[data-act=open-15]')
      assert.equal(direct.url(), url + '#map/pair/2')
      await direct.goBack()
      await direct.waitForSelector('.atlas')
      await direct.goBack()
      await direct.waitForSelector('.home')
    } finally {
      await direct.close()
    }
    console.log(
      'PASS',
      engine,
      '불투명 카드 12개, 첫 진입과 08번 뒤로·무르기, 뒤로/앞으로, 이어하기와 15번 직접 링크',
    )
  } finally {
    await g.close()
  }
}
