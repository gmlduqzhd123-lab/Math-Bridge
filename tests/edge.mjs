import assert from 'node:assert/strict'
import { a, b, setup, key, checkExport, sizes } from './support.mjs'
export async function devices(browser, url, engine = 'chromium') {
  const g = await setup(browser, url, true, true)
  const { page, size, load, snap, layout, click, place, record, content, solve } = g
  await load()
  assert.deepEqual(await page.locator('.modes button').allTextContents(), [
    '혼자 하기',
    '짝과 도전',
    '교사 시연',
  ])
  assert.equal(await page.locator('.modes .primary').getAttribute('data-act'), 'solo')
  for (const [w, h] of sizes.slice(3)) {
    await size(w, h)
    await layout('홈 ' + w)
    await snap(engine + '-home-' + w)
  }
  await click('pair')
  assert.match(await page.locator('.voyage').innerText(), /짝과 도전/)
  await click('world-1')
  await size(360, 800)
  await layout('지도 360')
  await snap(engine + '-map-360')
  await click('open-10')
  for (const [w, h] of sizes) {
    await size(w, h)
    await layout(engine + ' 7장 ' + w, true)
    await snap(engine + '-tiles-' + w)
  }
  for (const [w, h] of [
    [320, 640],
    [412, 915],
    [430, 932],
    [768, 1024],
    [820, 1180],
    [768, 600],
    [1440, 900],
    [1920, 1080],
  ]) {
    await size(w, h)
    await layout(engine + ' 추가 기기 ' + w + '×' + h, true)
  }
  await size(360, 800)
  await place(12, 1)
  await place(18, 0)
  await layout('두 자리 360', true)
  await click('hint')
  await click('hint-next')
  await snap(engine + '-hint-360')
  await click('close')
  assert.equal(
    await g
      .el('hint')
      .innerText()
      .then((s) => s.replace(/\s+/g, ' ')),
    '힌트 다시 보기',
  )
  await snap(engine + '-numbers-360')
  await layout(engine + ' 2단계 힌트 이후', true)
  await click('map')
  await click('open-03')
  await place(2, 1)
  await click('hint')
  await click('hint-next')
  assert.match(await content(), /가운데 수를 바꿔/)
  await click('close')
  assert.deepEqual((await record('03')).board, [null, 2, null, null, null])
  await click('hint')
  assert.match(await content(), /1단계 ·/)
  await click('close')
  await click('map')
  await click('open-08')
  for (const [w, h] of sizes) {
    await size(w, h)
    await layout(engine + ' 식 ' + w, true)
    if (w === 360) await snap(engine + '-formulas-360')
    await click('hint')
    await layout('힌트' + w)
    await click('close')
  }
  await size(390, 844)
  await click('map')
  await click('open-04')
  for (const [v, i] of [
    [4, 1],
    [2, 3],
    [3, 0],
    [5, 2],
  ])
    await place(v, i)
  await click('tile-6')
  await snap(engine + '-phone-390')
  assert.equal(await page.locator('.pos4 span').innerText(), '6')
  await click('check')
  await click('retry')
  await solve(b)
  await click('compare')
  await snap(engine + '-phone-compare')
  await click('map')
  await click('open-02')
  await solve([1, 2, 3, 4, 5])
  assert.match(await content(), /가로 다시 생각해요/)
  await click('clue')
  await click('dismiss')
  await click('slot-1')
  await click('return')
  assert.equal((await record('02')).board[1], null)
  await click('menu')
  await click('reset')
  await click('reset-yes')
  assert.deepEqual((await record('02')).board, Array(5).fill(null))
  await g.close()
  console.log('PASS ' + engine + ' T08 T16 6개 화면, 터치·힌트·복합식·두 자리 수·두 줄 오답')
}
export async function keyboard(browser, url) {
  const g = await setup(browser, url, false)
  const { page, record, load, content } = g
  await load()
  const press = async (a, button = 'Enter') => {
    for (let i = 0; i < 42; i++) {
      if ((await page.evaluate(() => document.activeElement.dataset.act)) === a) {
        await page.keyboard.press(button)
        return
      }
      await page.keyboard.press('Tab')
    }
    throw Error('초점 도달 불가 ' + a)
  }
  const place = async (v, i) => {
    await press('tile-' + v, 'Space')
    await press('slot-' + i)
  }
  await press('settings')
  await press('difficulty-2')
  await page.keyboard.press('Escape')
  await press('sound')
  await press('solo')
  assert.match(await page.locator('.voyage').innerText(), /혼자 하기/)
  await press('world-1')
  assert.match(await page.locator('.map-summary').innerText(), /혼자 하기/)
  await press('open-01')
  await press('hint')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.act), 'hint')
  await press('tile-1')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.selected').count(), 0)
  await place(5, 0)
  await place(1, 2)
  await press('slot-2')
  await press('slot-0')
  await place(2, 3)
  await place(4, 4)
  await press('check')
  await page.waitForSelector('.result')
  const first = await record('01', 'solo')
  await press('map')
  await press('home')
  await press('settings')
  await press('audio')
  await press('motion')
  await page.keyboard.press('Escape')
  await press('pair')
  await press('world-1')
  await press('open-01')
  for (const [v, i] of [
    [1, 0],
    [2, 3],
    [4, 4],
    [5, 2],
  ])
    await place(v, i)
  await press('check')
  assert.match(await content(), /첫 다리/)
  assert.deepEqual((await record('01')).first, first.first)
  assert.equal(await page.locator('.crossing').count(), 0)
  await press('next')
  assert.match(await content(), /빈칸 찾기/)
  await g.close()
  console.log('PASS T13 키보드 Tab, Enter, Space, Esc 단독으로 두 모드 완료, 소리·동작 설정')
}
export async function recovery(browser, url) {
  const g = await setup(browser, url)
  await g.load()
  await g.click('solo')
  await g.click('world-1')
  await g.click('open-01')
  await g.place(4, 4)
  await g.click('menu')
  await g.click('home')
  await g.click('pair')
  await g.click('world-1')
  await g.click('open-04')
  await g.solve(a)
  await g.page.evaluate((key) => {
    const d = JSON.parse(localStorage[key])
    d.recordsByMode.solo['01'].board = [1, 2, 3, 4, 5]
    localStorage[key] = JSON.stringify(d)
  }, key)
  await g.page.reload()
  await g.page.waitForSelector('dialog[open]')
  await g.snap('recovery')
  assert.deepEqual((await g.record()).first, a)
  assert.equal((await g.record('01', 'solo')).board[1], 2)
  await g.click('close')
  await g.click('practice')
  const t = Number(await g.page.locator('.rack .tile').first().innerText())
  await g.place(t, 0)
  assert.equal((await g.record('01', 'solo')).board[1], 2)
  await g.click('problem')
  await g.click('repair-solo-0')
  assert.equal(await g.record('01', 'solo'), undefined)
  assert.deepEqual((await g.record()).first, a)
  await g.close()
  for (const type of ['getItem', 'setItem']) {
    const x = await setup(browser, url, true, false, (p) =>
      p.addInitScript((type) => {
        Storage.prototype[type] = () => {
          throw new DOMException('저장 차단', 'SecurityError')
        }
      }, type),
    )
    await x.load()
    if (type === 'setItem') await x.click('pair')
    await x.page.waitForSelector('dialog[open]')
    assert.match(await x.content(), /이 탭에서만/)
    await x.click('close')
    if (type === 'getItem') await x.click('pair')
    await x.click('world-1')
    await x.click('open-04')
    await x.solve(a)
    await x.click('map')
    await x.click('activity')
    const result = await checkExport(x)
    assert.deepEqual(result[0].first, a)
    await x.click('new')
    await x.click('close')
    if (type === 'setItem') {
      await x.click('new')
      await x.click('erase')
      assert.match(await x.content(), /지우지 못했어요/)
    }
    await x.close()
  }
  console.log('PASS T12 손상 격리·복구, 읽기/쓰기 차단, 메모리 내보내기, 삭제 실패')
}
export async function fallback(browser, url) {
  // Only the failure injection cases need direct control of image and JSON requests.
  // Other tests, including music playback, run with the production service worker.
  const x = await setup(
    browser,
    url,
    true,
    false,
    (p) =>
      p.route('**/missions-*.json', (r) => r.fulfill({ json: { version: 1, missions: [] } }), { times: 1 }),
    'block',
  )
  await x.page.waitForSelector('[data-act="reload"]')
  assert.match(await x.content(), /열지 못했어요/)
  await x.click('reload')
  await x.load()
  await x.close()
  for (const file of ['otter', 'forest']) {
    const g = await setup(
      browser,
      url,
      true,
      false,
      (p) => p.route('**/' + file + '-*.webp', (r) => r.abort()),
      'block',
    )
    await g.load()
    await g.click('pair')
    await g.click('world-1')
    await g.click('open-04')
    await g.page.waitForSelector(file === 'otter' ? '.otter span:not([hidden])' : '.scene.no-forest')
    await g.snap('fallback-' + file)
    await g.solve(a)
    assert.deepEqual((await g.record()).first, a)
    await g.close()
  }
  console.log('PASS T15 잘못된 JSON 재시도 및 두 원화 개별 누락 시 복구')
}
export async function interrupted(browser, url) {
  const g = await setup(browser, url, false)
  await g.load()
  await g.click('pair')
  await g.click('world-1')
  await g.click('open-04')
  await g.solve(a)
  await g.page.reload()
  await g.page.waitForSelector('.result')
  assert.equal((await g.record()).checks, 1)
  await g.click('retry')
  await g.solve(b)
  await g.click('map')
  await g.page.waitForTimeout(2200)
  assert.equal(await g.page.locator('.crossing,.result').count(), 0)
  await g.click('open-04')
  assert.equal((await g.record()).checks, 2)
  await g.close()
  console.log('PASS 연출 중 새로고침 및 지도 이동 후 결과 보존·중복 없음')
}
