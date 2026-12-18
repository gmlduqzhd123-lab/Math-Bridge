import { Extra } from '../src/extra-games.ts'
import { bonusFor } from '../src/journey.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { campaign, worlds, worldOf, firstId, size, flagCount } from '../src/catalog.ts'
import { solveCenter } from '../src/rules.ts'
import { setup, checkExport, sizes } from './support.mjs'
const json = (name) => JSON.parse(readFileSync('sudari-spec/data/' + name + '.json', 'utf8'))
const { list } = campaign(json('missions'), json('teaching'))
const boards = (m) => m.tiles.map((v) => solveCenter(m, v)).filter(Boolean)
export async function tour(browser, url) {
  const g = await setup(browser, url, true, true)
  const { load, page, click, content, snap, record, layout, size: resize, audit, el } = g
  await load()
  await click('pair')
  await page.waitForSelector('.atlas')
  await audit('세계 지도')
  await snap('atlas')
  for (const [w, h] of [...sizes, [320, 640], [768, 1024], [667, 375]]) {
    await resize(w, h)
    await layout('세계 지도 ' + w)
    if (w === 390) await snap('atlas-phone')
  }
  await resize(1024, 768)
  for (let i = 0; i < 5; i++) {
    await click('world-' + (i + 1))
    const w = worlds[i]
    assert.match(await content(), new RegExp(w.name))
    assert.equal(await page.locator('.stop').count(), size)
    assert.equal(await page.locator('.stop.current strong').innerText(), firstId(i))
    await layout('월드 ' + w.name)
    await snap('map-' + (i + 1))
    for (const m of list.filter((m) => worldOf(m.id) === i)) {
      const id = m.id
      await click('open-' + id)
      await layout('미션 ' + id, true)
      if (i > 0) {
        assert.equal(await page.locator('.buddy.friend-' + (i - 1)).count(), 1)
        assert.equal(await page.locator('.puppet [data-gift="' + (i - 1) + '"]').count(), 1)
      }
      if (m.previous) {
        const prev = await record(String(Number(id) - 1))
        assert.deepEqual((await record(id)).board, prev.first)
      }
      if (m.challenge === 'fill') assert.equal(await page.locator('.vacant').count(), 2)
      if (m.challenge === 'restore') assert.equal(await page.locator('.vacant').count(), 0)
      if (['15', '29', '45', '60'].includes(id)) {
        await snap('play-' + id)
        await audit('새 미션 ' + id)
        for (const [w, h] of [
          [360, 800],
          [844, 390],
          [390, 844],
        ]) {
          await resize(w, h)
          await layout('미션 ' + id + ' ' + w, true)
          if (w === 390) await snap('play-' + id + '-phone')
        }
        await resize(1024, 768)
      }
      if (i > 0) {
        await page.evaluate(() => {
          for (const a of ['hint', 'hint-next', 'close'])
            document.querySelector('[data-act="' + a + '"]').click()
        })
        assert.equal((await record(id)).hintStep, 2)
      }
      if (id === '60') {
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await click('menu')
        await click('motion')
        await click('close')
      }
      const answers = boards(m)
      if (id === '15') {
        await click('slot-2')
        await click('slot-4')
        await click('check')
      } else await g.solve(answers.at(-1))
      if (id === '60') {
        // Measure both friends in the same frame before a slow PNG capture can outlast the celebration.
        const frame = await page.waitForFunction(() => {
          const buddy = document.querySelector('.meet.arrived .buddy')
          const guest = document.querySelector('.meet.arrived .companion')
          if (!buddy || !guest || buddy.getAnimations().some((a) => a.playState === 'running')) return false
          return [buddy, guest].map((el) => el.getBoundingClientRect().toJSON())
        })
        const [buddy, guest] = await frame.jsonValue()
        await frame.dispose()
        assert(buddy.x >= guest.x + guest.width || buddy.y >= guest.y + guest.height, '동행과 새 친구가 겹침')
        await snap('friends-crossing')
        await page.waitForSelector('.result')
      }
      const p = await record(id)
      assert(p.first, id)
      assert.equal(p.checks, 1)
      assert.equal(await page.locator('.high-five').count(), 1)
      assert.equal(await page.locator('.bonus-card').count(), Number(Number(id) % 4 === 0), id)
      if (Number(id) % 4 === 0) {
        const task = bonusFor(Number(id) / 4 - 1)
        assert.match(await content(), new RegExp(task.title))
        await layout('보너스 ' + id)
        if (id === '12') await snap('golden-mistake')
        await click('bonus-' + task.answer)
        assert.equal(await page.locator('.bonus-win').count(), 1)
        await click('repair-start')
        const fix = new Extra(m, p.board, 'repair', Number(id))
        const wrong = fix.hidden.filter((j) => fix.board[j] !== fix.original[j])
        if (id === '12') {
          await snap('mentor')
          await audit('수달 선생님')
        }
        for (const j of wrong) await click('quiz-spot-' + j)
        if (fix.single) await click('quiz-value-' + fix.original[wrong[0]])
        await click('quiz-check')
        assert.match(await page.locator('.quiz-note').innerText(), /고마워, 선생님/)
        await click('close')
        assert.deepEqual(await record(id), p)
      }
      if (m.challenge === 'spare') assert.match(await content(), /남은 숫자/)
      if (m.previous) assert.match(await content(), /처음 세로/)
      if (Number(id) % size === 0) {
        assert.equal(await page.locator('.reunion').count(), 1)
        assert.equal(await page.locator('.friend-parade .animal').count(), i + 1)
        assert.equal(await page.locator('.student-result h1').innerText(), '다리 12개 완성!')
        assert.match(await content(), new RegExp(w.animal))
        if (i === 4) await snap('reunion')
        await page.reload()
        await page.waitForSelector('.result')
        assert.equal(await page.locator('.badge-banner,.reunion').count(), 0)
      }
      if (m.allowNewCenter) {
        await click('retry')
        await g.solve(answers.find((b) => b[1] !== p.first[1]))
        if (id === '60') await click('skip')
        const after = await record(id)
        assert(after.second && after.second[1] !== p.first[1], id)
        await page.evaluate(() => {
          for (let i = 0; i < 2; i++) document.querySelector('[data-act="compare"]').click()
        })
        assert.equal(await page.locator('.change-row').count(), 3)
        assert.doesNotMatch(await content(), /NaN|undefined|Infinity/)
      } else assert.equal(await el('retry').count(), 0)
      await click('map')
    }
    assert.equal(await page.locator('.done').count(), 12)
    assert.equal(await page.locator('.map-tip .chapter-4 .animal').count(), 3)
    assert.match(await page.locator('.map-tip').innerText(), /수첩/)
    await click('worlds')
    assert.equal(await page.locator('.isle.reached').count(), i + 1)
    assert.equal(await page.locator('.beacon').count(), i + 1)
    if (i < 4) {
      await click('journal')
      await click('album-' + i)
      await click('wear-' + i)
      assert.equal((await g.state()).gifts.pair, i)
      assert.equal((await g.state()).gifts.solo, null)
      await click('buddy-' + i)
      assert.equal(await el('buddy-' + i).getAttribute('aria-pressed'), 'true')
      await click('close')
      await page.reload()
      await page.waitForSelector('.atlas')
      assert.equal((await g.state()).companions.pair, i)
      assert.equal((await g.state()).gifts.pair, i)
    }
  }
  await snap('atlas-complete')
  await audit('세계 완주')
  assert.match(await content(), /60\/60/)
  assert.match(await content(), /44\/44/)
  await click('journal')
  for (let i = 0; i < worlds.length; i++) {
    await click('album-' + i)
    await click('wear-' + i)
    assert.equal((await g.state()).gifts.pair, i)
    await click('wear-' + i)
    assert.equal((await g.state()).gifts.pair, null)
    assert.equal(await page.locator('.earned').count(), 6)
    assert.equal(await page.locator('.postcard.souvenir').count(), 5)
    assert.match(await page.locator('.album-note').innerText(), new RegExp(worlds[i].animal))
  }
  await click('buddy-4')
  assert.equal((await g.state()).companions.pair, 4)
  await snap('complete-album')
  await audit('모험 앨범')
  await resize(360, 800)
  await snap('album-phone')
  await layout('앨범 360')
  await click('buddy-4')
  assert.equal((await g.state()).companions.pair, null)
  assert.equal((await g.state()).companions.solo, null)
  await click('close')
  await snap('atlas-complete-phone')
  for (const [w, h] of [
    [320, 640],
    [667, 375],
    [768, 1024],
    [844, 390],
  ]) {
    await resize(w, h)
    await layout('완주한 세계 지도 ' + w)
  }
  await resize(360, 800)
  await click('home')
  await click('activity')
  const exported = await checkExport(g)
  assert.equal(exported.length, 60)
  assert.equal(exported.filter((e) => e.second).length, flagCount)
  await click('home')
  await click('solo')
  assert.match(await content(), /0\/60/)
  assert.equal(await page.locator('.isle.reached').count(), 0)
  await g.close()
  console.log(
    'PASS 다섯 월드 60/60, 깃발 44/44, 친구 5, 동행·교체·해제, 보너스와 실수 고치기 15/15, 완주 기념품 5개, 하이파이브, 배지 30, 앨범·모드 격리·내보내기',
  )
}
export async function extension(browser, url, engine = 'chromium') {
  const g = await setup(browser, url, true, true)
  const { page, click, load, size, layout, record, content, snap, el } = g
  await load()
  await size(390, 844)
  await click('solo')
  await click('world-5')
  await click('open-60')
  await layout('60번 세로 ' + engine, true)
  await click('hint')
  assert.equal(await page.locator('.pos0.traced,.pos1.traced,.pos2.traced').count(), 3)
  await click('hint-next')
  assert.equal(await page.locator('.pos3.traced,.pos1.traced,.pos4.traced').count(), 3)
  await click('close')
  await g.place(2, 1)
  await page.reload()
  await page.waitForSelector('.board')
  assert.equal((await record('60', 'solo')).board[1], 2)
  await click('map')
  await click('worlds')
  await click('world-3')
  await click('open-27')
  await size(844, 390)
  await layout('27번 가로 ' + engine, true)
  for (const [i, v] of [4, 2, 8, 1, 3].entries()) await g.place(v, i)
  await click('check')
  assert.match(await content(), /남은 숫자\s+6/)
  await click('map')
  await click('home')
  await size(1280, 800)
  await click('teacher')
  assert.equal(await page.locator('#jump option').count(), 60)
  for (const id of ['15', '17', '25', '42', '57', '60']) {
    await page.selectOption('#jump', id)
    await click('teach')
    await click('prompts')
    await page.locator('summary').click()
    assert.doesNotMatch(await content(), /undefined|NaN/)
    await click('close')
    await click('teach')
    await click('reveal-all')
    assert.equal(await page.locator('.vacant').count(), 0)
    await click('reveal-end')
  }
  await click('exit')
  assert.equal(await el('resume-solo-27').count(), 1)
  await size(360, 800)
  await click('solo')
  await snap('expansion-' + engine)
  await g.close()
  console.log('PASS ' + engine + ' 확장 월드 터치, 새로고침, 남는 수, 교사 60개 미션 선택과 예시 전환')
}

// Exercise every pair of rules, including long equations and team role labels.
export async function headers(browser, url) {
  const g = await setup(browser, url, true, true)
  const { page } = g
  await g.load()
  const screens = [
    ...sizes,
    [320, 640],
    [667, 375],
    [768, 1024],
    [768, 600],
    [320, 480],
    [320, 568],
    [360, 585],
  ]
  for (const [w, h] of screens) {
    await g.size(w, h)
    const issues = await page.evaluate(
      async (ids) => {
        await document.fonts.ready
        const bad = []
        for (const id of ids) {
          location.hash = 'play/pair/' + id
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          if (!document.querySelector('.sign')?.innerText.includes(id)) throw Error('미션 전환 ' + id)
          const rect = (s) => document.querySelector(s)?.getBoundingClientRect()
          function overlap(a, b) {
            const A = rect(a),
              B = rect(b)
            if (
              A?.width &&
              B?.width &&
              A.bottom > B.top + 1 &&
              A.top < B.bottom - 1 &&
              A.right > B.left + 1 &&
              A.left < B.right - 1
            )
              bad.push([id, a, b])
          }
          for (const control of ['.move-back', '.top-actions'])
            for (const label of ['.rules', '.who', '.sign']) overlap(control, label)
          overlap('.chat', '.otter')
          overlap('.chat', '.rules')
          overlap('.rules', '.board')
          overlap('.board', '.dock')
          for (const e of document.querySelectorAll('.sign,.rule,.phone-brief')) {
            if (
              e.scrollWidth > e.clientWidth + 1 ||
              (!e.querySelector('.who') && e.scrollHeight > e.clientHeight + 1)
            )
              bad.push([id, e.className])
          }
        }
        return bad
      },
      list.map((m) => m.id),
    )
    assert.deepEqual(issues, [], w + '×' + h + ' ' + JSON.stringify(issues.slice(0, 4)))
  }
  await g.close()
  console.log('PASS 미션 60개 × 화면 13종, 조작 버튼·규칙·역할 표시 및 게임판 배치 780건')
}
