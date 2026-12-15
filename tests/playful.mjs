import assert from 'node:assert/strict'
import { setup, a } from './support.mjs'

export async function playful(browser, url, engine = 'chromium') {
  const g = await setup(browser, url, true, true, async (page) => {
    await page.addInitScript(() => {
      window.voices = []
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        if (/\/[hv]-[A-Z]\d*-.*\.mp3$/.test(this.src)) window.voices.push(this)
        return play.call(this)
      }
    })
  })
  const { page, click, el, size, snap, record, audit, solve, place } = g
  const tap = async (...actions) => {
    for (const a of actions) await click(a)
  }
  try {
    await g.load()
    await size(360, 800)
    await tap('pair', 'world-1', 'open-04')
    await click('pal-0')
    await page.locator('.pal-heart').waitFor()
    assert.equal(await page.locator('.weather.drift').isVisible(), false)
    await click('read-horizontal')
    assert.match(await page.locator('.toast').innerText(), /소리를 켜면.*12/)
    assert.equal(await page.evaluate(() => window.voices.length), 0)
    await click('sound')
    await click('read-horizontal')
    await page.waitForFunction(() => window.voices[0]?.currentTime > 0)
    assert(await page.locator('.read-horizontal .horizontal.speaking').isVisible())
    await snap('read-rule-' + engine)
    await click('read-vertical')
    await page.waitForFunction(() => window.voices[1]?.currentTime > 0)
    assert(await page.evaluate(() => window.voices[0].paused))
    await click('sound')
    assert(await page.evaluate(() => window.voices.every((v) => v.paused)))
    await tap('hint', 'hint-next', 'hint')
    assert.equal(await page.locator('.fork-picks button').count(), 2)
    await click('choose-1')
    assert.match(await page.locator('.fork-note').innerText(), /다른 수/)
    await snap('two-choices-' + engine)
    if (engine === 'chromium') await audit('두 수 힌트')
    await click('choose-3')
    assert.equal((await record()).board[1], 3)
    await click('undo')
    for (const [i, v] of a.slice(0, 4).entries()) await place(v, i)
    assert.equal(await page.locator('.last-space.pos4').count(), 1)
    await click('tile-7')
    assert.equal((await record()).board[4], 7)
    await click('tile-6')
    assert.deepEqual((await record()).board, a)
    assert.equal((await record()).checks, 0)
    await click('undo')
    assert.equal((await record()).board[4], 7)
    await tap('slot-4', 'tile-6', 'check')
    await el('quiz-start').waitFor()
    assert.equal(await page.locator('.short-goal .walked').count(), 1)
    const before = await record()
    await tap('quiz-start', 'quiz-spot-0', 'quiz-spot-2', 'quiz-pass')
    await snap('pair-quiz-' + engine)
    if (engine === 'chromium') await audit('짝에게 문제 내기')
    await tap('quiz-spot-0', 'quiz-value-1', 'quiz-value-3', 'quiz-check')
    assert.match(await page.locator('.quiz-note').innerText(), /가로/)
    await tap('quiz-reset', 'quiz-value-5', 'quiz-spot-0', 'quiz-value-3', 'quiz-check')
    assert.match(await page.locator('.quiz-note').innerText(), /다른 방법/)
    await snap('pair-answer-' + engine)
    await tap('quiz-again', 'quiz-spot-0', 'quiz-pass', 'quiz-value-3', 'quiz-check')
    await el('quiz-again').waitFor()
    await click('close')
    assert.deepEqual(await record(), before)
    await click('map')
    await size(320, 480)
    await el('open-12').evaluate((e) => e.scrollIntoView({ block: 'center' }))
    const top = await page.evaluate(() => scrollY)
    assert(top > 0)
    await tap('open-12', 'map')
    await page.waitForFunction(() => scrollY > 0)
    assert(Math.abs((await page.evaluate(() => scrollY)) - top) < 3)
    console.log(
      'PASS ' +
        engine +
        ' 소리 끄기·한국어 두 규칙 재생·중단, 친구 인사, 두 수 힌트, 마지막 칸 변경·무르기, 4칸 목표, 짝 문제·다른 정답·기록 보호, 지도 위치',
    )
  } finally {
    await g.close()
  }
}
