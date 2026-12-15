import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isWinningBoard, solveCenter, validBoard, fits } from '../src/rules.ts'
import { initial, available, move, undoMove } from '../src/board.ts'
import { validate, change, hint2, equation } from '../src/content.ts'
import { fresh, submit, hint, startAttempt, totals } from '../src/progress.ts'
import { key, StudentStore, validRecord } from '../src/storage.ts'
const read = (file) => JSON.parse(readFileSync(new URL('../sudari-spec/data/' + file, import.meta.url)))
const data = read('missions.json'),
  notes = read('teaching.json')
const list = validate(data, notes),
  m = list[3]
const a = [3, 4, 5, 2, 6],
  b = [2, 3, 7, 1, 5],
  c = [1, 5, 6, 3, 7]
const mem = () => ({
  text: null,
  getItem() {
    return this.text
  },
  setItem(k, v) {
    assert.equal(k, key)
    this.text = v
  },
})
test('원본과 앱의 타일, 규칙, 발문 및 24개 힌트 일치', () => {
  assert.deepEqual(
    list,
    data.missions.map(({ qa, ...mission }) => mission),
  )
  assert.equal(Object.keys(notes).length, 12)
  for (const [i, m] of list.entries()) {
    assert.deepEqual(
      m.tiles.filter((c) => solveCenter(m, c)),
      data.missions[i].qa.centers,
    )
    assert.deepEqual(initial(m), [null, m.lockedCenter, null, null, null])
    for (const field of ['tiles', 'question', 'horizontal', 'vertical', 'id', 'lockedCenter']) {
      const bad = structuredClone(data)
      bad.missions[i][field] = field === 'tiles' ? [1, 2, 3, 4, 4] : '<script>'
      assert.throws(() => validate(bad, notes))
    }
  }
  assert.throws(() => validate(data, { ...notes, '03': { hint1: '', hint2: ' ', teacherNote: '123' } }))
  assert.throws(() => validate({ ...data, version: 0 }, notes))
  assert.throws(() => validate({ ...data, missions: list.slice(1) }, notes))
  assert.equal(fits('S012', [3, 4, 5]), false)
  assert.equal(fits('D2', [6, 4, 2]), false)
  assert.equal(fits('B3', [1, 2, 3]), false)
  for (const x of [
    null,
    undefined,
    true,
    [],
    Array(5),
    [1, 2, 3, 4, 4],
    [3, 4, 5, '2', 6],
    [3, 4, 5, 2, null],
    [3, 4, 5, 2, 6, 7],
  ])
    assert.equal(isWinningBoard(m, x), false)
  assert.match(equation('B3', [3, 6, 12]), /12 ÷ 3 = 4/)
})
test('T01/T03 고정·회수·교환·실행 취소와 타일 보존, 이력 50수', () => {
  const one = list[0],
    f = fresh(one)
  assert(!move(one, f, 3, null))
  assert(!move(one, f, 3, 2))
  assert(!move(one, f, 2, 1))
  assert.deepEqual(f, fresh(one))
  for (const m of list) {
    const p = fresh(m)
    for (let i = 0; i < 140; i++) {
      const idx = i % 6
      move(m, p, m.tiles[(i * 3 + Math.floor(i / 7)) % m.tiles.length], idx === 5 ? null : idx)
      assert(validBoard(m, p.board))
      assert.deepEqual(
        [...available(m, p.board), ...p.board.filter(Boolean)].sort((a, b) => a - b),
        m.tiles,
      )
    }
    assert.equal(p.undo.length, 50)
    for (let i = 0; i < 50; i++) assert(undoMove(p))
    assert(!undoMove(p))
  }
})
test('T04–T07 미완성, 연속 제출 방지, 재도전, 실제 변화량', () => {
  const p = fresh(m)
  p.board = [3, 4, 5, 2, null]
  assert.equal(submit(m, p), 'incomplete')
  assert.equal(p.checks, 0)
  move(m, p, 7, 4)
  assert.equal(submit(m, p), 'wrong')
  assert.equal(submit(m, p), 'duplicate')
  hint(p)
  move(m, p, 6, 4)
  assert.equal(submit(m, p), 'success')
  assert.equal(submit(m, p), 'duplicate')
  assert.equal(p.checks, 2)
  assert.deepEqual(p.first, a)
  startAttempt(m, p, 'retry')
  assert.notEqual(p.board, p.first)
  move(m, p, 5, 0)
  assert.equal(submit(m, p), 'same')
  assert.equal(p.second, null)
  startAttempt(m, p, 'retry')
  assert.deepEqual(p.board, a)
  p.board = b.slice()
  assert.equal(submit(m, p), 'success')
  assert.deepEqual(p.first, a)
  assert.deepEqual(p.second, b)
  assert.match(change(a, b).answer, /1 줄어서 양옆의 합은 1 커졌어요/)
  assert.match(change(b, c).answer, /2 커져서 양옆의 합은 2 줄었어요/)
  assert.equal(change(b, c).sides, '2 + 7 = 9 → 1 + 6 = 7')
})
test('T08 가운데만 고정한 둘째 힌트와 재도전 예외', () => {
  const p = fresh(list[2])
  p.board[1] = 2
  assert.match(hint2(list[2], p, notes['03']), /바꿔/)
  p.board = [6, 4, 3, 2, null]
  assert.match(hint2(m, p, notes['04']), /이미 놓은/)
  p.board = a.slice()
  submit(m, p)
  startAttempt(m, p, 'retry')
  assert.match(hint2(m, p, notes['04']), /다른 가운데/)
})
test('T09/T14 모든 미션 완료·깃발·연습 시 원본과 통계 보존', () => {
  const records = {}
  for (const m of list) {
    const p = (records[m.id] = fresh(m))
    p.board = data.missions[Number(m.id) - 1].qa.examples[0].slice()
    assert.equal(submit(m, p), 'success')
    assert(validRecord(m, p))
  }
  assert.deepEqual(totals(records), { bridges: 12, flags: 0 })
  for (const m of list) {
    const p = records[m.id],
      q = data.missions[Number(m.id) - 1].qa
    startAttempt(m, p, 'retry')
    if (m.allowNewCenter) {
      p.board = q.examples.at(-1).slice()
      assert.equal(submit(m, p), 'success')
    } else assert.equal(p.phase, 'firstResult')
    const orig = structuredClone(p)
    startAttempt(m, p, 'practice')
    hint(p)
    hint(p)
    p.board = orig.first.slice()
    assert.equal(submit(m, p), 'success')
    for (const field of ['first', 'second', 'checks', 'maxHint']) assert.deepEqual(p[field], orig[field])
    assert(validRecord(m, p))
  }
  assert.deepEqual(totals(records), { bridges: 12, flags: 9 })
})
test('T10/T12 부분 복원, 손상된 값 격리 및 명시적 초기화, 저장 실패 시 보존', () => {
  const storage = mem(),
    store = new StudentStore(list, false, storage)
  const p = store.open(m, 'pair')
  p.board = a.slice()
  submit(m, p)
  startAttempt(m, p, 'retry')
  move(m, p, 7, 0)
  hint(p)
  store.open(list[0], 'solo')
  store.save()
  const d = JSON.parse(storage.text)
  d.recordsByMode.solo['01'].board[1] = 4
  storage.text = JSON.stringify(d)
  const after = new StudentStore(list, false, storage)
  assert.deepEqual(after.data.recordsByMode.pair['04'], p)
  assert.equal(after.damaged.solo.size, 1)
  after.open(list[0], 'solo')
  after.save()
  assert.deepEqual(JSON.parse(storage.text).recordsByMode.solo, d.recordsByMode.solo)
  assert(after.repair('solo', '01'))
  assert.equal(JSON.parse(storage.text).recordsByMode.solo['01'].board[1], 3)
  const keep = storage.text
  for (const raw of [
    '{',
    JSON.stringify({ ...d, contentVersion: 0 }),
    JSON.stringify({ ...d, schemaVersion: 2 }),
  ]) {
    storage.text = raw
    const bad = new StudentStore(list, false, storage)
    assert(bad.badRoot)
    assert(!bad.save())
    assert.equal(storage.text, raw)
  }
  storage.text = keep
  storage.setItem = () => {
    throw Error('denied')
  }
  assert(!after.clear())
  assert(after.blocked)
  assert.deepEqual(after.data.recordsByMode.pair['04'], p)
  assert.equal(storage.text, keep)
  for (const overrides of [
    { id: '05' },
    { phase: 'compare' },
    { first: null },
    { first: [1, 2, 3, 4, 5] },
    { second: a },
    { undo: [[]] },
    { checked: true, board: a, phase: 'play' },
    { checks: -1 },
    { maxHint: 3 },
    { board: [3, 4, 2, 2, 6] },
  ])
    assert(!validRecord(m, { ...p, ...overrides }))
})

test('학습 도움은 선택한 규칙만 풀이하고 비교 단계마다 한 줄만 공개한다', async () => {
  const { expression, thinking, changes } = await import('../src/learning.ts')
  assert.equal(thinking(m, a, 0), '')
  assert.equal(expression(m, 'horizontal', [3, 4, null, null, null], true), '3 + 4 + □ → 목표 12 · 현재 7')
  assert.match(expression(m, 'vertical', [3, 4, 5, 2, 7], true), /\(\+2\).*\(\+3\)/)
  assert.match(expression(list[7], 'horizontal', [3, 4, 12, 2, 6], true), /계산값 12/)
  assert.match(expression(list[7], 'vertical', [3, 4, 12, 2, 6], true), /계산값 6/)
  assert.match(expression(list[10], 'horizontal', [2, 6, 4, 3, 9], true), /0 · 0 · 0/)
  for (const mission of list) {
    for (const level of [1, 2]) {
      for (const board of [
        initial(mission),
        solveCenter(mission, data.missions[Number(mission.id) - 1].qa.centers[0]),
      ]) {
        assert.doesNotMatch(thinking(mission, board, level), /undefined|null|NaN|맞아요|오답/)
      }
    }
    if (mission.allowNewCenter) {
      const valid = mission.tiles.map((n) => solveCenter(mission, n)).filter(Boolean)
      for (const stage of [0, 1, 2]) {
        const html = changes(mission, valid[0], valid[1], stage)
        assert.equal((html.match(/class="change-row"/g) || []).length, stage + 1)
        assert.doesNotMatch(html, /undefined|null|NaN/)
      }
    }
  }
})
test('배지 6개는 첫 풀이와 다른 가운데 기록으로 다시 계산한다', async () => {
  const { badges } = await import('../src/adventure.ts')
  const byId = {}
  const achieved = () =>
    badges(byId)
      .filter((x) => x.done)
      .map((x) => x.index)
  assert.deepEqual(achieved(), [])
  for (const mission of list) {
    const p = (byId[mission.id] = fresh(mission))
    const boards = mission.tiles.map((n) => solveCenter(mission, n)).filter(Boolean)
    p.board = boards[0]
    assert.equal(submit(mission, p), 'success')
    if (mission.id === '01') assert.deepEqual(achieved(), [0])
    if (mission.id === '04') assert.deepEqual(achieved(), [0, 1])
    if (mission.allowNewCenter) {
      startAttempt(mission, p, 'retry')
      assert.equal(submit(mission, p), 'same')
      p.checked = false
      p.board = boards[1]
      assert.equal(submit(mission, p), 'success')
    }
  }
  assert.deepEqual(achieved(), [0, 1, 2, 3, 4, 5])
  startAttempt(m, byId['04'], 'practice')
  assert.equal(achieved().length, 6)
})
test('기존 저장 파일은 도움 끔으로 열고 새 설정과 짝 차례는 복원한다', () => {
  const storage = mem()
  const old = new StudentStore(list, false, storage)
  old.open(m, 'pair')
  delete old.data.settings.musicVolume
  delete old.data.settings.aid
  delete old.data.settings.alternate
  assert(old.save())
  const upgraded = new StudentStore(list, false, storage)
  assert.equal(upgraded.problem, false)
  assert.equal(upgraded.data.settings.musicVolume, 45)
  assert.equal(upgraded.data.settings.aid, 0)
  assert.equal(upgraded.data.settings.alternate, false)
  upgraded.data.settings.aid = 2
  upgraded.data.settings.alternate = true
  upgraded.open(m, 'pair').turn = 2
  upgraded.save()
  const restored = new StudentStore(list, false, storage)
  assert.deepEqual(restored.data, upgraded.data)
  assert.equal(Object.hasOwn(restored.exportActivity().activities[0], 'turn'), false)
})
