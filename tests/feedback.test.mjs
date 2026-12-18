import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { campaign } from '../src/catalog.ts'
import { profile, exampleOrder, difference, think } from '../src/answers.ts'
import { cardsFor, decksFor } from '../src/cards.ts'
import { fresh } from '../src/progress.ts'
import { variations, prepareStart } from '../src/journey.ts'
import { solutions, twoChoices } from '../src/coaching.ts'
import { isWinningBoard, exampleBoard } from '../src/rules.ts'
import { label, evaluate } from '../src/content.ts'
import { AnotherWay } from '../src/riddle.ts'
import { StudentStore, validRecord } from '../src/storage.ts'
import { inspectBackup } from '../src/records.ts'
import { move, undoMove } from '../src/board.ts'
const read = (n) => JSON.parse(readFileSync('sudari-spec/data/' + n + '.json', 'utf8'))
const { list } = campaign(read('missions'), read('teaching'))
const counts = [
  2, 4, 3, 8, 4, 2, 6, 4, 12, 36, 96, 6, 2, 8, 2, 4, 2, 4, 1, 4, 34, 1, 8, 32, 2, 2, 1, 6, 10, 4, 1, 4, 2, 2,
  12, 22, 24, 12, 2, 2, 84, 84, 28, 120, 8, 96, 34, 432, 2, 6, 2, 2, 10, 4, 6, 96, 22, 4, 168, 6,
]
test('60개 기본 문제의 정답 수, 44개 깃발, 교사 예시와 빈칸 조건', () => {
  assert.equal(list.length, counts.length)
  for (const [i, m] of list.entries()) {
    const { all, centers, kind } = profile(m)
    assert.equal(all.length, counts[i], m.id)
    assert.equal(kind === '정답 찾기', counts[i] === 1)
    assert.equal(centers.length > 1, m.allowNewCenter)
    assert.deepEqual(new Set(exampleOrder(m)), new Set(all))
    assert(all.every((b) => evaluate(m, b).every((r) => r.right)))
  }
  assert.equal(profile(list[42]).kept.length, 2)
  assert.equal(profile(list[48]).kept.length, 1)
  assert.equal(profile(list[47]).all.length, 432)
})
test('기본 60개와 연습 360개에서 난이도별 카드, 정답 집합과 힌트 전수 검사', () => {
  let checked = 0
  let expanded = 0
  for (const m of [...list, ...list.flatMap(variations)]) {
    const before = solutions(m)
    const [normal, hard] = decksFor(m)
    assert(before.length > 0)
    assert.equal(new Set(hard).size, hard.length)
    assert.deepEqual(hard.slice(0, normal.length), normal)
    assert.deepEqual(normal.slice(0, m.tiles.length), m.tiles)
    if (['switch', 'restore', 'spare'].includes(m.challenge)) assert.deepEqual(hard, m.tiles)
    else {
      assert.equal(normal.length, 8)
      assert([8, 9].includes(hard.length))
      expanded++
    }
    const withExtras = { ...m, tiles: hard }
    // Enumerate actual acceptance, including combinations of several distractors.
    const found = []
    function visit(b) {
      if (b.length === 5) {
        checked++
        if (isWinningBoard(withExtras, b)) found.push(b.join())
        return
      }
      for (const n of hard) if (!b.includes(n)) visit([...b, n])
    }
    visit([])
    assert.deepEqual(found.sort(), before.map((b) => b.join()).sort(), m.id)
    for (const d of [0, 1, 2]) {
      const p = fresh(m)
      prepareStart(m, p, d)
      const pool = cardsFor(m, p, d)
      assert(exampleBoard(m).every((n) => pool.includes(n)))
      const hint = twoChoices(m, p, pool)
      if (hint) assert(hint.valid.every((n) => m.tiles.includes(n) && pool.includes(n)))
      for (const rule of [m.horizontal, m.vertical]) {
        assert.doesNotMatch(label(rule, true, true), /증가|감소|undefined|NaN/)
        assert.doesNotMatch(label(rule, false, false), /undefined|NaN/)
      }
    }
    for (let slot = 0; slot < 5; slot++) assert.doesNotMatch(think(m, before[0], slot), /undefined|null|NaN/)
  }
  console.log('전체 추가 카드 배치 검사', checked, '확장한 문제', expanded)
})
test('10개 미션에서 어떤 마지막 칸도 남은 카드가 전부 정답이 되지 않음', () => {
  for (const id of [9, 10, 11, 37, 44, 46, 47, 48, 56, 59]) {
    const m = list[id - 1]
    for (const tiles of decksFor(m)) {
      const game = { ...m, tiles }
      for (const b of solutions(m))
        for (let i = 0; i < 5; i++) {
          if (i === 1 && m.lockedCenter !== null) continue
          assert(
            tiles.some((n) => !b.includes(n) && !isWinningBoard(game, b.with(i, n))),
            m.id,
          )
        }
    }
  }
})
test('이전 전체 백업, 난이도 변경, 추가 카드 무르기와 연습 저장 복원', () => {
  const storage = {
    getItem() {
      return this.data ?? null
    },
    setItem(_, v) {
      this.data = v
    },
  }
  const s = new StudentStore(list, false, storage)
  const m = list[3]
  const p = s.open(m, 'solo')
  const json = () => JSON.stringify({ kind: 'sudari-save', version: 1, data: s.data })
  delete s.data.settings.simpleWords
  assert.equal(inspectBackup(json(), list).settings.simpleWords, true)
  s.data.settings.simpleWords = 'yes'
  assert.throws(() => inspectBackup(json(), list))
  s.data.settings.simpleWords = false
  const rack = cardsFor(m, p, 2)
  const extra = rack.at(-1)
  assert(!m.tiles.includes(extra))
  assert(move({ ...m, tiles: rack }, p, extra, 0))
  assert(move({ ...m, tiles: rack }, p, 3, 0))
  assert(cardsFor(m, p, 0).includes(extra))
  assert(s.save())
  const old = inspectBackup(json(), list).recordsByMode.solo['04']
  assert(undoMove(old))
  assert.equal(old.board[0], extra)
  assert(validRecord(m, old))
  assert(!validRecord(m, { ...old, board: [99, null, null, null, null] }))
  for (const task of list)
    for (const [variant, v] of variations(task).entries()) {
      const copy = { ...fresh(v), first: exampleBoard(task), phase: 'practice', variant }
      const tiles = cardsFor(v, copy, 2)
      assert(move({ ...v, tiles }, copy, tiles.at(-1), 0))
      assert(validRecord(task, copy))
    }
})
test('다른 배치 찾기에서 같은 답, 순서, 카드 구성과 가운데 변경을 구별', () => {
  const kinds = new Set()
  for (const m of list) {
    const a = solutions(m)[0]
    for (const b of solutions(m)) {
      const q = new AnotherWay(m, a)
      const k = difference(a, b)
      kinds.add(k)
      for (const i of q.hidden) q.act('quiz-spot-' + i)
      for (const i of q.hidden) q.put(i, b[i])
      q.act('quiz-check')
      assert.equal(q.stage, k === 'same' ? 'solve' : 'won')
      assert.deepEqual(q.original, a)
    }
  }
  assert.deepEqual(kinds, new Set(['order', 'center', 'numbers', 'same']))
})
