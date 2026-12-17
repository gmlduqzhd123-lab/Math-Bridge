import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
export const data = JSON.parse(readFileSync('sudari-spec/data/missions.json', 'utf8')).missions
export const key = 'sudari:forest:v1'
export const a = [3, 4, 5, 2, 6],
  b = [2, 3, 7, 1, 5],
  c = [1, 5, 6, 3, 7]
export const sizes = [
  [1536, 1024],
  [1280, 800],
  [1024, 768],
  [390, 844],
  [360, 800],
  [844, 390],
]
export const errors = []
mkdirSync('evidence/screens', { recursive: true })
export async function setup(browser, url, reduced = true, touch = false, init, serviceWorkers = 'allow') {
  const context = await browser.newContext({
    viewport: { width: 1536, height: 1024 },
    hasTouch: touch,
    serviceWorkers,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  page.on('request', (r) => {
    if (!r.url().startsWith(url)) errors.push('외부 요청 ' + r.url())
  })
  if (init) await init(page)
  await page.goto(url)
  const el = (a) => page.locator('[data-act="' + a + '"]').first()
  const click = async (a) => {
    if (['secret-map', 'alternate-map', 'practice', 'retry', 'center-pick', 'original'].includes(a))
      await el(a).waitFor({ state: 'attached' })
    const group = el(a).locator('xpath=ancestor::details[not(@open)]/summary')
    if (await group.count()) await group.first().click()
    if (touch) await el(a).tap()
    else await el(a).click()
    // Native history traversal completes on popstate, after the button's click handler.
    if (a === 'exit' || a === 'home') await page.locator('.home').waitFor()
    if (a === 'worlds') await page.locator('.atlas').waitFor()
    if (a === 'map') await page.locator('.map-world,.atlas').first().waitFor()
  }
  const snap = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'evidence/screens/' + name + '.png', fullPage: true })
  }
  const size = async (w, h) => {
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate(() => window.scrollTo(0, 0))
  }
  const state = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
  const record = async (id = '04', mode = 'pair') => (await state()).recordsByMode[mode][id]
  const place = async (v, i) => {
    await click('tile-' + v)
    if ((await el('slot-' + i).getAttribute('data-value')) !== String(v)) await click('slot-' + i)
  }
  const solve = async (solution) => {
    await page.evaluate((values) => {
      const action = (a) => {
        const target = document.querySelector('[data-act="' + a + '"]')
        if (!target) throw Error('조작 불가 ' + a)
        target.click()
      }
      for (const [i, v] of values.entries()) {
        const src = Array.from(document.querySelectorAll('.cell span')).findIndex(
          (s) => s.textContent === String(v),
        )
        if (src === i) continue
        if (src < 0 && !document.querySelector('.cell.pos' + i).classList.contains('vacant')) {
          action('slot-' + i)
          action('tile-' + v)
          continue
        }
        action(src < 0 ? 'tile-' + v : 'slot-' + src)
        if (document.querySelector('.pos' + i).getAttribute('data-value') !== String(v)) action('slot-' + i)
      }
      action('check')
    }, solution)
  }
  const content = () => page.locator('body').innerText()
  const audit = async (name) => {
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    for (const x of result.violations)
      errors.push(
        name +
          ' ' +
          x.id +
          ': ' +
          x.nodes
            .slice(0, 3)
            .map((n) => n.target + ' ' + n.failureSummary)
            .join(', '),
      )
  }
  const layout = async (label, game = false) => {
    await page.evaluate(() => document.fonts.ready)
    const bad = await page.evaluate((game) => {
      const issues = []
      const q = (s) => document.querySelector(s)
      const rect = (s) => q(s).getBoundingClientRect()
      if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('가로 넘침')
      const modal = q('dialog[open]')
      for (const el of (modal || document).querySelectorAll('button,select')) {
        // Buttons in the scrollable proof must be tappable once scrolled into view,
        // without moving the always-visible map and next buttons.
        const panel = el.closest('.student-result .result-body')
        const prev = panel?.scrollTop
        if (panel && panel.scrollHeight > panel.clientHeight)
          panel.scrollTop +=
            el.getBoundingClientRect().top -
            panel.getBoundingClientRect().top -
            (panel.clientHeight - el.offsetHeight) / 2
        const r = el.getBoundingClientRect()
        if (
          panel &&
          r.width &&
          (r.top < panel.getBoundingClientRect().top - 1 ||
            r.bottom > panel.getBoundingClientRect().bottom + 1)
        )
          issues.push('풀이 안의 버튼 잘림 ' + el.dataset.act)
        if (!r.width) {
          if (panel) panel.scrollTop = prev
          continue
        }
        if (r.width < 47.9 || r.height < 47.9 || r.x < -0.5 || r.right > innerWidth + 0.5)
          issues.push(el.dataset.act + ' ' + [r.x, r.width, r.height])
        if (game && innerHeight > 700 && (r.bottom > innerHeight + 1 || r.top < -0.5))
          issues.push('잘림 ' + el.dataset.act)
        const cx = r.left + r.width / 2,
          cy = r.top + r.height / 2
        if (cy >= 0 && cy < innerHeight && !el.contains(document.elementFromPoint(cx, cy)))
          issues.push('가림 ' + el.dataset.act)
        if (panel) panel.scrollTop = prev
      }
      if (game) {
        const hint = rect('[data-act="hint"]')
        const pieces = [...document.querySelectorAll('.tile')].map((e) => e.getBoundingClientRect())
        for (const r of pieces)
          if (
            (r.left < hint.right && r.right > hint.left && r.bottom > hint.top && r.top < hint.bottom) ||
            r.bottom > rect('.rack').bottom + 1 ||
            r.top < rect('.rack').top - 1
          )
            issues.push('받침대 밖 타일 ' + r.toJSON().y)
        if (new Set(pieces.map((r) => Math.round(r.top))).size > 2) issues.push('받침대 3줄')
        if (rect('.rules').bottom >= rect('.board').top || rect('.board').bottom > rect('.dock').top)
          issues.push('규칙·판·받침대 겹침')
        const friend = rect('.otter'),
          left = rect('.pos0')
        if (friend.right > left.left && friend.bottom > left.top) issues.push('수달·타일 겹침')
        for (const s of ['.sign', '.rules', '.board', '.dock']) {
          const r = rect(s)
          if (r.left < -0.5 || r.right > innerWidth + 0.5) issues.push(s + ' 넘침')
        }
      }
      for (const e of document.querySelectorAll('.stats .icon')) {
        const r = e.getBoundingClientRect(),
          parent = e.parentElement.getBoundingClientRect()
        if (r.height > 0 && (r.top < parent.top || r.bottom > parent.bottom))
          issues.push('완료 수 아이콘 겹침')
      }
      return issues
    }, game)
    if (bad.length) errors.push(label + ' ' + bad.join(', '))
  }
  const load = () => page.locator('.home').waitFor()
  const close = () => context.close()
  return { page, load, el, click, size, snap, state, record, place, solve, content, audit, layout, close }
}
export async function checkExport(g) {
  const received = g.page.waitForEvent('download')
  await g.page
    .locator('dialog[open] [data-act="export"],body:not(:has(dialog[open])) [data-act="export"]')
    .first()
    .click()
  const file = await received
  assert.match(file.suggestedFilename(), /^sudari-activity-\d{8}\.json$/)
  const output = JSON.parse(readFileSync(await file.path(), 'utf8'))
  assert.deepEqual(Object.keys(output), ['schemaVersion', 'contentVersion', 'activities'])
  for (const row of output.activities) {
    assert.deepEqual(Object.keys(row), ['mode', 'id', 'summary', 'first', 'second'])
    assert.deepEqual(Object.keys(row.summary), ['success', 'flag', 'checks', 'maxHint', 'explained'])
  }
  return output.activities
}
