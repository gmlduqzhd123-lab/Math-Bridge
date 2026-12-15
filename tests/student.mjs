import assert from 'node:assert/strict'
import { setup, a, b } from './support.mjs'

export async function student(browser, url, engine = 'chromium') {
  const g = await setup(browser, url, true, true)
  const { click, el, load, layout, page, place, record, size, snap, solve, state } = g
  async function visibleButtons(actions) {
    const out = await page.evaluate(
      (keys) =>
        keys.filter((key) => {
          const e = document.querySelector('[data-act="' + key + '"]')
          if (!e) return true
          const r = e.getBoundingClientRect()
          return (
            r.left < -0.5 ||
            r.right > innerWidth + 0.5 ||
            r.top < -0.5 ||
            r.bottom > innerHeight + 0.5 ||
            r.width < 47.9 ||
            r.height < 47.9 ||
            !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
        }),
      actions,
    )
    assert.deepEqual(out, [])
  }
  const controls = ['hint', 'check', 'undo', 'menu', 'map', 'sound']
  try {
    await load()
    await size(320, 568)
    await click('pair')
    await page.locator('.start-here').waitFor()
    await click('world-1')
    assert.equal(await page.locator('.suggested strong').innerText(), '01')
    await click('alternate-map')
    assert.equal((await state()).settings.alternate, true)
    await click('open-04')
    for (const [w, h] of [
      [320, 480],
      [320, 568],
      [360, 585],
      [375, 667],
      [390, 844],
      [667, 375],
      [768, 600],
      [1024, 768],
    ]) {
      await size(w, h)
      await visibleButtons(controls)
      await layout('학생 ' + w + '×' + h, true)
      await click('hint')
      await visibleButtons([...controls, 'close'])
      await click('close')
    }
    await size(320, 568)
    await click('map')
    await click('open-02')
    await click('map')
    await click('open-01')
    assert.equal(await page.locator('.vacant').count(), 1)
    assert.equal(await page.locator('.vacant.last-space').count(), 1)
    await click('tile-4')
    assert.equal(await page.locator('.can-swap').count(), 0)
    assert.equal(await page.locator('.vacant').count(), 0)
    assert.equal(await page.locator('.quick-filled span').innerText(), '4')
    assert.match(await page.locator('.phone-brief').innerText(), /다리 확인/)
    await click('check')
    await visibleButtons(['map', 'next', 'page-result'])
    await click('page-result')
    await page.waitForFunction(() => document.querySelector('.result-body').scrollTop > 0)
    await visibleButtons(['map', 'next'])
    await click('next')
    assert.equal(await page.locator('.vacant').count(), 2)
    await click('map')
    await click('open-04')
    await place(7, 1)
    await click('menu')
    await click('difficulty-0')
    await click('easy-keep')
    assert.equal((await record()).board[1], 7)
    await page.reload()
    await page.waitForSelector('.thinking')
    assert.equal((await record()).board[1], 7)
    await click('menu')
    await click('difficulty-0')
    await click('easy-new')
    assert.equal(await page.locator('.vacant').count(), 2)
    await click('menu')
    await click('difficulty-1')
    await click('close')
    await place(3, 0)
    await click('tile-4')
    await page.locator('.can-swap').waitFor()
    await click('slot-1')
    await solve([3, 4, 5, 2, 7])
    assert.equal(await page.locator('.inspect-line').count(), 3)
    await solve([3, 7, 5, 2, 4])
    assert.match(await page.locator('.feedback').innerText(), /가운데 7로는/)
    await solve(a)
    await visibleButtons(['map', 'next'])
    await click('retry')
    await solve(b)
    await visibleButtons(['map', 'next'])
    await click('compare')
    await visibleButtons(['map', 'next'])
    await snap('student-result-' + engine)
    await click('map')
    await click('worlds')
    await click('home')
    assert.match(await page.locator('.resume').innerText(), /짝과 도전.*초록빛 숲속 강/)
    console.log(
      'PASS',
      engine,
      '작은 화면 8종, 미리 방문한 01·02, 번갈아 놓기, 쉬움 전환, 두 줄 단서와 고정 이동 버튼',
    )
  } finally {
    await g.close()
  }
}
