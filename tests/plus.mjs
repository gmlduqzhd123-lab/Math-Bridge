import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setup, a, b } from './support.mjs'
import { campaign } from '../src/catalog.ts'
import { exampleBoard } from '../src/rules.ts'
import { dayNumber, daily } from '../src/extra-games.ts'
const read = (n) => JSON.parse(readFileSync('sudari-spec/data/' + n + '.json', 'utf8'))
const { list } = campaign(read('missions'), read('teaching'))

export async function plus(browser, url, engine = 'chromium') {
  const g = await setup(browser, url, true, true)
  const { page, load, click, el, size, state, record, place, snap, audit, layout } = g
  const tap = async (...acts) => {
    for (const act of acts) await click(act)
  }
  const picks = async (board, ids) => {
    for (const i of ids) await tap('quiz-spot-' + i, 'quiz-value-' + board[i])
    await click('quiz-check')
  }
  try {
    await load()
    page.setDefaultTimeout(10000)
    await size(360, 800)
    const today = dayNumber(new Date(await page.evaluate(() => Date.now())))
    const day = daily(list, {}, 1, today)
    await click('today')
    for (const [i, q] of day.entries()) {
      assert.deepEqual(
        await page.locator('.quiz-grid .mystery').allTextContents(),
        q.board.map((v) => String(v ?? '?')),
      )
      if (i === 1) {
        await snap('three-bridges-' + engine)
        if (engine === 'chromium') await audit('오늘의 모험')
      }
      if (i === 2) {
        const ids = q.hidden.filter((j) => q.original[j] !== q.board[j])
        await tap('quiz-check', 'quiz-reset')
        for (const j of ids) await click('quiz-spot-' + j)
        if (q.single) await click('quiz-value-' + q.original[ids[0]])
        await click('quiz-check')
      } else await picks(q.original, q.hidden)
      if (i < 2) await click('trip-next')
    }
    assert.equal((await state()).stamp, today)
    await page.locator('.trip-stamp').waitFor()
    await snap('stamp-' + engine)
    await click('close')
    await page.reload()
    await load()
    assert.match(await el('today').innerText(), /✓/)
    assert.deepEqual((await state()).recordsByMode, { pair: {}, solo: {} })
    await tap('pair', 'world-1', 'secret-map', 'open-04')
    await page.locator('.guide-horizontal').waitFor()
    assert.match(await page.locator('.phone-brief').innerText(), /1번이 설명하고 2번이/)
    await snap('partner-task-' + engine)
    await click('tile-3')
    await el('slot-0').focus()
    assert.match(await page.locator('.preview-math').innerText(), /3.*12/)
    assert.deepEqual((await record()).board, [null, null, null, null, null])
    await click('slot-0')
    await place(4, 1)
    await place(5, 2)
    await page.locator('.guide-vertical').waitFor()
    assert.match(await page.locator('.phone-brief').innerText(), /2번이 설명하고 1번이/)
    await place(2, 3)
    await tap('tile-7', 'check', 'slot-0', 'slot-1')
    assert.equal(await page.locator('.kept-line').count(), 3)
    assert.equal(await el('undo').innerText(), '무르기')
    await tap('undo', 'slot-0', 'slot-3')
    assert.equal(await el('undo').innerText(), '줄 복구')
    await snap('line-restore-' + engine)
    await click('undo')
    assert.deepEqual((await record()).board, [3, 4, 5, 2, 7])
    await tap('slot-4', 'tile-1', 'check')
    assert.equal((await record()).mistakes, 2)
    await tap('slot-4', 'tile-7', 'check')
    assert.match(await el('hint').innerText(), /두 수 힌트/)
    await tap('hint', 'close', 'slot-4', 'tile-1', 'check')
    assert.equal((await record()).mistakes, 4)
    await click('hint')
    await snap('assist-' + engine)
    await click('place-together')
    assert.equal((await record()).checks, 4)
    assert.deepEqual((await record()).board, a)
    await click('check')
    await page.locator('.replay summary').waitFor()
    const before = await record()
    await tap('center-pick', 'center-play-3')
    await size(320, 568)
    await layout('가운데 선택')
    await snap('pick-center-' + engine)
    if (engine === 'chromium') await audit('내 숫자로 도전')
    await size(667, 375)
    await picks(b, [0, 2, 3, 4])
    assert.match(await page.locator('.quiz-note').innerText(), /네가 고른/)
    await click('close')
    assert.deepEqual(await record(), before)
    await size(360, 800)
    await tap('map', 'secret-map', 'open-08', 'menu', 'difficulty-0', 'close')
    await page.locator('.guide-horizontal,.guide-vertical').first().waitFor()
    assert.equal(await page.locator('.focus-row').count(), 3)
    await snap('step-line-' + engine)
    console.log(
      'PASS ' +
        engine +
        ' 오늘의 모험 세 판·도장 유지, 비밀 작전 설명 교대, 미리보기·맞힌 줄 복구, 네 단계 오답 도움, 가운데 수 선택 및 활동 분리',
    )
  } finally {
    await g.close()
  }
}
export async function lively(browser, url) {
  const g = await setup(browser, url, false, true, undefined, 'block')
  const { page, load, click, size, snap, solve, el } = g
  try {
    await load()
    await size(320, 568)
    await click('pair')
    await click('world-1')
    await click('open-04')
    await page.locator('.example-strip').waitFor()
    await snap('first-example')
    await click('tile-3')
    assert.equal(await page.locator('.example-strip').count(), 0)
    await click('undo')
    await click('read-vertical')
    const demo = page.locator('.example-strip')
    assert.match(await demo.innerText(), /\+2/)
    await click('slot-1')
    await click('undo')
    // Force playback to start after the normal 3.1 s caption timeout.
    const clip = '**/h-S12-*.mp3'
    await page.route(clip, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3600))
      await route.continue()
    })
    await click('sound')
    const response = page.waitForResponse(clip, { timeout: 10000 })
    await click('read-horizontal')
    assert.ok((await response).ok())
    const highlight = page.locator('.read-horizontal .horizontal.speaking')
    assert.ok(await highlight.isVisible())
    assert.match(await page.locator('.toast').innerText(), /12/)
    await highlight.waitFor({ state: 'detached', timeout: 10000 })
    await page.locator('.toast').waitFor({ state: 'detached' })
    await click('sound')
    console.log('PASS 음성 3.6초 지연 시 읽는 줄과 자막 유지 및 종료 후 복원')
    const styles = []
    for (const i of [0, 12, 24, 36, 48]) {
      const m = list[i]
      await page.goto(url + '#play/solo/' + m.id)
      await page
        .locator('.scene .sign')
        .filter({ hasText: m.id + ' ' })
        .waitFor()
      await solve(exampleBoard(m))
      await el('skip').waitFor()
      styles.push(
        await page.locator('.crossing .puppet').evaluate((el) => getComputedStyle(el).animationName),
      )
      await click('skip')
      await page.locator('.result').waitFor()
    }
    assert.deepEqual(styles, ['river-leap', 'lotus-leap', 'balance-step', 'ice-slide', 'crystal-skip'])
    console.log('PASS 자동 예시 재생·건너뛰기·다시 보기와 다섯 세계의 수달 건너기 동작')
  } finally {
    await g.close()
  }
}
