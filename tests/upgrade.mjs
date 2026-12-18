import assert from 'node:assert/strict'
import { setup, a } from './support.mjs'

async function point(el) {
  const r = await el.boundingBox()
  assert(r)
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

export async function interaction(browser, url) {
  const g = await setup(browser, url, true, true)
  const { page, click, load, size, el, snap, place, record, layout, audit } = g
  await load()
  await size(1024, 768)
  await click('pair')
  await click('world-1')
  await click('open-04')
  const drag = async (from, to, touch = false) => {
    const start = await point(el(from)),
      end = await point(typeof to === 'string' ? el(to) : to)
    if (touch) {
      const session = await page.context().newCDPSession(page)
      const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
      await send('touchStart', [start])
      await send('touchMove', [{ x: start.x, y: start.y - 32 }])
      await send('touchMove', [end])
      await page.waitForSelector('.drop-target')
      await send('touchEnd', [])
      await session.detach()
    } else {
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(end.x, end.y, { steps: 5 })
      assert.equal(await page.locator('.drag-ghost').count(), 1)
      await page.mouse.up()
    }
    assert.equal(await page.locator('.drag-ghost,.lifting,.drop-target').count(), 0)
  }
  const stable = await point(el('tile-7'))
  await drag('tile-4', 'slot-1')
  assert.deepEqual((await record()).board, [null, 4, null, null, null])
  assert.deepEqual(await point(el('tile-7')), stable)
  assert.equal(await page.locator('[data-used="4"]').count(), 1)
  await drag('slot-1', page.locator('.sign'))
  assert.equal((await record()).undo.length, 1)
  await drag('tile-3', 'slot-0')
  assert.deepEqual((await record()).board, [3, 4, null, null, null])
  await drag('slot-0', 'slot-1')
  assert.deepEqual((await record()).board, [4, 3, null, null, null])
  await drag('slot-1', page.locator('.rack'))
  assert.deepEqual((await record()).board, [4, null, null, null, null])
  await el('undo').click()
  assert.deepEqual((await record()).board, [4, 3, null, null, null])
  await el('undo').click()
  assert.deepEqual((await record()).board, [3, 4, null, null, null])
  await click('hint')
  assert.equal(await page.locator('dialog[open]').count(), 0)
  await click('hint-next')
  await click('hint-prev')
  await click('tile-2')
  await snap('guide-live')
  assert.equal(await page.locator('.traced').count(), 3)
  await click('slot-3')
  assert.equal(await page.locator('.guide').count(), 0)
  await click('menu')
  await click('alternate')
  await click('aid-1')
  await click('close')
  assert.match(await page.locator('.thinking').innerText(), /3 \+ 4 \+ □/)
  assert.doesNotMatch(await page.locator('.thinking').innerText(), /현재/)
  const turn = () => page.locator('.who.active').innerText()
  const before = await turn()
  await place(5, 2)
  assert.notEqual(await turn(), before)
  await click('undo')
  assert.equal(await turn(), before)
  await click('menu')
  await click('aid-2')
  await click('close')
  await page.reload()
  await page.waitForSelector('.thinking')
  assert.equal(await turn(), before)
  assert.match(await page.locator('.thinking').innerText(), /현재 7/)
  await snap('pair-help')
  await audit('짝과 계산 도움')
  for (const [w, h] of [
    [360, 800],
    [844, 390],
  ]) {
    await size(w, h)
    await layout('짝 도움 ' + w, true)
    assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1))
    await click('check')
    assert.equal(await page.locator('.thinking,.guide').count(), 0)
    await click('hint')
    await click('close')
  }
  await g.solve(a)
  await click('retry')
  assert.equal(await page.locator('.horizontal .who.active').innerText(), '2번 차례')
  await click('first-look')
  await click('close')
  await g.solve([1, 2, 3, 4, 5])
  for (const [w, h] of [
    [320, 640],
    [360, 800],
    [667, 375],
    [844, 390],
  ]) {
    await size(w, h)
    await page.evaluate(() => document.fonts.ready)
    assert(
      await page.evaluate(() => {
        const bubble = document.querySelector('.feedback')
        const box = bubble.getBoundingClientRect()
        const goal = document.querySelector('.goal').getBoundingClientRect()
        return (
          (!goal.width || goal.bottom <= box.top || goal.top >= box.bottom) &&
          box.bottom < document.querySelector('.dock').getBoundingClientRect().top
        )
      }),
      '재도전 안내와 단서 겹침 ' + w,
    )
    if (w === 667) await snap('retry-error-667')
  }
  await click('clue')
  await click('dismiss')
  assert(await el('first-look').isVisible())
  await size(1024, 768)
  await click('map')
  await click('open-01')
  // Visiting 04 first still leaves the introductory 01 board with 4 in the tray.
  const initial = (await record('01')).board
  assert.deepEqual(initial, [1, 3, 5, 2, null])
  await drag('tile-4', 'slot-1')
  assert.match(await page.locator('.toast').innerText(), /자물쇠/)
  assert.deepEqual((await record('01')).board, initial)
  assert.equal((await record('01')).undo.length, 0)
  await click('menu')
  await click('aid-0')
  await click('fullscreen')
  await page.waitForFunction(() => document.fullscreenElement !== null)
  await click('menu')
  await click('fullscreen')
  await page.waitForFunction(() => !document.fullscreenElement)
  await click('menu')
  await click('home')
  await click('solo')
  await click('world-1')
  await click('journal')
  assert.equal(await page.locator('.earned').count(), 0)
  await click('close')
  await click('open-04')
  await drag('tile-4', 'slot-1', true)
  assert.deepEqual((await record('04', 'solo')).board, [null, 4, null, null, null])
  await g.close()
  console.log(
    'PASS 고정 받침대, 마우스·터치 드래그, 힌트 중 조작, 도움 3단계, 짝 교대, 전체 화면, 모드별 배지',
  )
}

export async function teaching(browser, url) {
  const g = await setup(browser, url)
  const { page, click, load, size, el, snap, place, state, audit } = g
  await load()
  await size(1024, 768)
  await click('pair')
  await click('world-1')
  await click('open-04')
  await place(2, 0)
  await click('menu')
  await click('home')
  const student = await state()
  await click('teacher')
  await page.selectOption('#jump', '04')
  const w = (await el('slot-0').boundingBox()).width
  await click('zoom')
  assert((await el('slot-0').boundingBox()).width > w)
  const tool = async (name) => {
    await click('teach')
    await page.locator('dialog[open] [data-act="' + name + '"]').click()
  }
  const values = () => page.locator('.cell span').allInnerTexts()
  await place(3, 0)
  await place(4, 1)
  const boardA = await values()
  await tool('shade')
  await click('close')
  assert.equal(await page.locator('.shade-1').count(), 1)
  await tool('focus-v')
  assert.equal(await page.locator('.focus-line').count(), 3)
  await click('pen')
  const canvas = page.locator('canvas.ink')
  const ink = () =>
    canvas.evaluate((c) => {
      const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      return pixels.some((v, i) => i % 4 === 3 && v > 0)
    })
  const line = async () => {
    const top = await point(el('slot-3')),
      bottom = await point(el('slot-4'))
    await page.mouse.move(top.x + 95, top.y)
    await page.mouse.down()
    await page.mouse.move(bottom.x + 95, bottom.y, { steps: 14 })
    await page.mouse.up()
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  }
  await line()
  assert(await ink())
  await click('eraser')
  await line()
  assert.equal(await ink(), false)
  await click('ink-undo')
  await page.waitForTimeout(90)
  assert(await ink())
  await click('highlighter')
  const pt = await point(el('slot-1'))
  await page.mouse.click(pt.x, pt.y)
  await snap('teacher-ink')
  await click('pen-end')
  assert.deepEqual(await values(), boardA)
  await tool('board-b')
  assert.deepEqual(await values(), ['?', '?', '?', '?', '?'])
  await place(3, 1)
  await place(1, 3)
  assert.equal(await ink(), false)
  const boardB = await values()
  await tool('boards')
  assert.equal(await page.locator('dialog .mini').count(), 2)
  await snap('two-boards')
  await audit('두 판 비교')
  await page.locator('dialog [data-act="board-a"]').click()
  assert.deepEqual(await values(), boardA)
  await page.waitForTimeout(90)
  assert(await ink())
  await page.selectOption('#jump', '10')
  await page.selectOption('#jump', '04')
  assert.deepEqual(await values(), boardA)
  await click('pen')
  await click('ink-clear')
  await click('pen-end')
  assert.equal(await ink(), false)
  await tool('reveal')
  assert.equal(await page.locator('.vacant').count(), 4)
  await click('reveal-all')
  assert.deepEqual(await values(), a.map(String))
  await click('reveal-prev')
  assert.equal(await page.locator('.vacant').count(), 1)
  await click('reveal-end')
  assert.deepEqual(await values(), boardA)
  await tool('board-b')
  assert.deepEqual(await values(), boardB)
  await tool('prompts')
  await page.locator('summary').click()
  assert.match(await page.locator('details').innerText(), /양옆의 합/)
  await click('close')
  await click('teach')
  await snap('teacher-tools')
  await audit('교사 도구')
  await click('close')
  await click('exit')
  assert.deepEqual(await state(), student)
  await click('teacher')
  await page.selectOption('#jump', '04')
  assert.equal(await page.locator('.vacant').count(), 5)
  await g.close()
  console.log(
    'PASS 교사 확대·명도·줄 강조, 판서·지우개·취소, 미션별 A/B판, 단계 공개와 원판 보존, 발문, 시연 격리',
  )
}
