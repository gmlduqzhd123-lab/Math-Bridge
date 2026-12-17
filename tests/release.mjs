import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { serve } from '../scripts/preview.mjs'
import { campaign } from '../src/catalog.ts'
import { finishPuzzle, splitClue } from '../src/inquiry.ts'
const { list } = campaign(
  ...['missions', 'teaching'].map((k) => JSON.parse(readFileSync('sudari-spec/data/' + k + '.json', 'utf8'))),
)
const live = process.env.SUDARI_SITE
const { url, server } = live ? { url: live } : await serve()
const problems = []
const key = 'sudari:forest:v1'
function app(page) {
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => problems.push(e.message))
  const el = (a) => page.locator('[data-act="' + a + '"]').first()
  const tap = async (...actions) => {
    for (const a of actions) await el(a).tap()
  }
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
  const open = async (path = url) => {
    const r = await page.goto(path)
    assert.equal(r.status(), 200)
    await page.locator('.home').waitFor()
  }
  return { page, el, tap, read, open }
}
const opts = { hasTouch: true, reducedMotion: 'reduce', viewport: { width: 360, height: 800 } }
async function play(browser) {
  const context = await browser.newContext(opts)
  try {
    const { page: p, tap, open, read, el } = app(await context.newPage())
    await open()
    for (const selector of ['[data-qr]', '[data-ys-install]']) {
      if (selector.includes('install') && (await p.evaluate(() => window.YSInstall.canPrompt()))) continue
      if (!(await p.locator(selector).isVisible())) await p.locator('.access summary').tap()
      await p.locator(selector).focus()
      await p.keyboard.press('Enter')
      await p.locator('.yq-card,.ysi-card').waitFor()
      for (const key of ['Shift+Tab', 'Tab']) {
        await p.keyboard.press(key)
        assert(await p.evaluate(() => !!document.activeElement.closest('[aria-modal=true]')))
      }
      await p.keyboard.press('Escape')
      assert(await p.locator(selector).evaluate((el) => document.activeElement === el))
    }
    if (await p.locator('.access[open]').count()) await p.locator('.access summary').tap()
    await tap(
      'pair',
      'world-1',
      'open-04',
      'tile-3',
      'slot-0',
      'tile-4',
      'slot-1',
      'tile-5',
      'slot-2',
      'tile-2',
      'slot-3',
      'tile-6',
      'check',
    )
    await p.locator('.result').waitFor()
    for (const [width, height] of [
      [667, 375],
      [320, 568],
      [768, 1024],
      [360, 800],
    ]) {
      await p.setViewportSize({ width, height })
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(100)
      assert(
        await p.evaluate(() => {
          const body = document.querySelector('.result-body').getBoundingClientRect()
          return (
            ['.question', '.proof'].every((s) => {
              const r = document.querySelector(s).getBoundingClientRect()
              return r.top >= body.top - 1 && r.bottom <= body.bottom + 1
            }) && document.documentElement.scrollWidth <= innerWidth + 1
          )
        }),
        'question and proof ' + width,
      )
    }
    await tap('study-menu', 'study-predict', 'study-predict-0')
    assert.match(await p.locator('dialog').innerText(), /맞았어/)
    await tap('close', 'study-menu', 'study-detect', 'study-detect-no')
    assert.match(await p.locator('dialog').innerText(), /맞았어/)
    await tap('study-detect', 'study-detect-yes')
    assert.match(await p.locator('dialog').innerText(), /맞았어/)
    await tap('close', 'study-menu', 'study-first', 'study-pass')
    assert.equal(await p.locator('dialog .clue-card').count(), 0)
    await tap('study-second', 'study-match', 'study-join-' + splitClue(list[3]).board[1])
    assert.match(await p.locator('dialog').innerText(), /두 카드에 모두 있던/)
    await tap('close')
    for (let i = 0; i < 2; i++) {
      await tap('study-menu', 'study-exit')
      const puzzle = finishPuzzle(list[3], i)
      if (i) await tap('study-hint')
      for (const j of puzzle.hidden) await tap('quiz-spot-' + j, 'quiz-value-' + puzzle.original[j])
      await tap('quiz-check')
      assert.equal((await read()).recordsByMode.pair['04'].exitCheck, i ? 'help' : 'solo')
      await tap('close')
    }
    await tap('map', 'activity', 'files')
    const [file] = await Promise.all([p.waitForEvent('download'), tap('backup')])
    const path = await file.path()
    const data = readFileSync(path, 'utf8')
    assert.equal(JSON.parse(data).kind, 'sudari-save')
    await tap('close', 'new', 'erase')
    await p.locator('.home').waitFor()
    assert.deepEqual((await read()).recordsByMode.pair, {})
    await tap('activity', 'files')
    for (const file of ['{}', data]) {
      const [pick] = await Promise.all([p.waitForEvent('filechooser'), tap('import')])
      await pick.setFiles({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(file) })
      if (file === '{}') await p.locator('.file-note').filter({ hasText: '파일을 열지' }).waitFor()
    }
    await tap('restore-confirm')
    await p.locator('.home').waitFor()
    assert.deepEqual((await read()).recordsByMode.pair['04'].first, [3, 4, 5, 2, 6])
    const before = await read()
    await tap('settings', 'guest-mode', 'switch-mode')
    await p.locator('.guest-exit').waitFor()
    await tap('solo', 'world-1', 'open-01', 'tile-4', 'check')
    await p.locator('.result').waitFor()
    assert.deepEqual(await read(), before)
    await p.goto(url + '?guest=1#home')
    await p.locator('.guest-exit').tap()
    await tap('switch-mode')
    await p.waitForURL(url + '#home')
    await tap('teacher', 'teach', 'course-edit')
    for (const id of ['01', '04']) {
      await p.selectOption('#course-list', id)
      await tap('course-add')
    }
    await tap('course-share')
    await p.waitForFunction(() => document.querySelector('.course-qr')?.dataset.ready === 'true')
    for (const [width, height] of [
      [320, 568],
      [667, 375],
      [1280, 720],
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(120)
      const rect = await p.locator('.course-qr').boundingBox()
      assert(
        Math.abs(rect.width - rect.height) < 1 &&
          rect.x >= 0 &&
          rect.x + rect.width <= width &&
          rect.height > 150,
        'QR must be square',
      )
    }
    await p.setViewportSize(opts.viewport)
    const href = await p.locator('.course-link').inputValue()
    assert.equal(href, url + '?course=pair.01.04#home')
    await open(href)
    await tap('course-start', 'tile-4', 'check', 'next')
    await p.waitForURL(/#play\/pair\/04$/)
    await el('next').waitFor()
    assert.match(await el('next').innerText(), /코스 마치기/)
    await tap('next')
    assert.match(await p.locator('dialog').innerText(), /코스를 마쳤어요/)
    console.log(
      'PASS',
      browser.browserType().name(),
      '키보드 초점·04 검산/질문 4종·예측·탐정·짝 단서·마무리 2종·백업 및 복원·공용 체험·교사 QR 코스',
    )
  } finally {
    await context.close()
  }
}
async function multi(browser) {
  const context = await browser.newContext(opts)
  try {
    const p = app(await context.newPage()),
      q = app(await context.newPage())
    await p.open()
    await q.open()
    await p.tap('solo', 'world-1', 'open-01', 'tile-4', 'check')
    await p.page.locator('.result').waitFor()
    await q.page.bringToFront()
    await q.tap('pair', 'world-1', 'open-04', 'tile-3', 'slot-0')
    const d = await p.read()
    assert(d.recordsByMode.solo['01'].first)
    assert.equal(d.recordsByMode.pair['04'].board[0], 3)
    await q.tap('map', 'activity', 'new', 'erase')
    await q.page.locator('.home').waitFor()
    await p.page.bringToFront()
    await p.page.locator('.home').waitFor()
    await p.tap('sound')
    assert.deepEqual((await p.read()).recordsByMode, { pair: {}, solo: {} })
    console.log('PASS 두 탭에서 기록 유지 및 새 모둠 초기화 후 이전 탭 쓰기')
  } finally {
    await context.close()
  }
}
async function offline(browser, full) {
  const { url, server } = await serve()
  const context = await browser.newContext(opts)
  try {
    const { page: p, tap, open } = app(await context.newPage())
    await open(url)
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
    if (full) {
      await tap('settings', 'offline')
      await p.locator('#offline-status').filter({ hasText: '준비 완료' }).waitFor()
    }
    server.close()
    server.closeAllConnections()
    await p.reload()
    await p.locator('.home').waitFor()
    await tap('solo', 'world-' + (full ? 5 : 1), 'open-' + (full ? '60' : '01'))
    await p.locator('.board').waitFor()
    await p.waitForFunction(() => document.querySelector('.scene img.forest')?.naturalWidth > 0)
    if (full) {
      await p.evaluate(() => {
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
          if (this.src.includes('/h-')) window.testVoice = this
          return play.call(this)
        }
      })
      await tap('sound', 'read-horizontal')
      await p.waitForFunction(() => window.testVoice?.currentTime > 0)
    }
    console.log('PASS 서버 종료 후', full ? '60번과 한국어 음성' : '첫 방문 직후 01번')
  } finally {
    if (server.listening) server.close()
    await context.close()
  }
}
try {
  for (const engine of process.argv.includes('--both') ? [chromium, webkit] : [chromium]) {
    const browser = await engine.launch()
    try {
      if (!process.argv.includes('--offline')) await play(browser)
      if (engine === chromium) {
        if (!process.argv.includes('--offline')) await multi(browser)
        if (!live) for (const all of [false, true]) await offline(browser, all)
      }
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual(problems, [])
} finally {
  server?.close()
}
