import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { campaign } from '../src/catalog.ts'
import { exampleBoard, isWinningBoard, validBoard } from '../src/rules.ts'
import { prepareStart, playingMission, variations, trayFor, practiceHints } from '../src/journey.ts'
import { fresh, submit, startAttempt } from '../src/progress.ts'
import { StudentStore, validRecord } from '../src/storage.ts'
import { hint2 } from '../src/content.ts'
const read = (name) => JSON.parse(readFileSync('sudari-spec/data/' + name + '.json', 'utf8'))
const { list } = campaign(read('missions'), read('teaching'))
test('보통 첫 네 판의 빈칸 1, 2, 4, 5 및 기존 저장판 우선', () => {
  const storage = {
    getItem() {
      return this.text ?? null
    },
    setItem(k, v) {
      this.text = v
    },
  }
  const s = new StudentStore(list, true, storage)
  for (const [i, m] of list.slice(0, 4).entries()) {
    const p = s.open(m, 'solo')
    assert.equal(p.board.filter((v) => v === null).length, [1, 2, 4, 5][i])
    const b = exampleBoard(m)
    assert(p.board.every((v, j) => v === null || v === b[j]))
    p.board = b
    assert.equal(submit(m, p), 'success')
  }
  const old = s.open(list[0], 'pair')
  delete old.intro
  old.board = [null, 3, null, 2, null]
  s.save()
  const restored = new StudentStore(list, false, storage)
  assert.deepEqual(restored.open(list[0], 'pair').board, old.board)
})
test('모든 쉬움 시작판의 선택지로 해결 가능하고 도전에서는 원래 배치를 유지한다', () => {
  for (const m of list) {
    const p = fresh(m)
    prepareStart(m, p, 0)
    const tray = trayFor(m, p, true)
    assert(!isWinningBoard(m, p.board))
    assert(exampleBoard(m).every((v) => tray.includes(v)))
    assert(p.board.every((v) => v === null || tray.includes(v)))
    if (!m.start && m.challenge !== 'spare') assert.equal(tray.length, 5)
    prepareStart(m, p, 2)
    assert.deepEqual(p.board, fresh(m).board)
  }
})
test('360개 연습판의 규칙, 타일, 정답과 새로고침 복원 및 원본 통계 보존', () => {
  for (const m of list) {
    const cases = variations(m)
    assert.equal(cases.length, 6)
    assert.equal(new Set([m, ...cases].map((v) => v.tiles.join(','))).size, 7)
    const p = fresh(m)
    p.board = exampleBoard(m)
    assert.equal(submit(m, p), 'success')
    for (const [i, task] of cases.entries()) {
      p.variant = i
      startAttempt(task, p, 'practice')
      assert(validRecord(m, p))
      assert.equal(playingMission(m, p), task)
      assert(validBoard(task, p.board))
      for (const axis of ['horizontal', 'vertical']) assert.equal(task[axis][0], m[axis][0])
      const solution = exampleBoard(task)
      assert(isWinningBoard(task, solution))
      assert.equal(new Set(task.tiles).size, task.tiles.length)
      prepareStart(task, p, 0)
      assert(validRecord(m, p))
      assert(!isWinningBoard(task, p.board))
      assert.doesNotMatch(hint2(task, p, practiceHints(task, p)), /NaN|undefined/)
      p.board = solution
      assert.equal(submit(task, p), 'success')
      assert(validRecord(m, p))
      assert.equal(p.checks, 1)
      assert.deepEqual(p.first, exampleBoard(m))
      assert.equal(p.second, null)
      assert.equal(validRecord(m, { ...p, variant: 9999 }), false)
    }
  }
})
