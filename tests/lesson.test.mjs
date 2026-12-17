import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { StudentStore } from '../src/storage.ts'
import { inspectBackup } from '../src/records.ts'
import { campaign } from '../src/catalog.ts'
import { courseUrl, parseCourse } from '../src/course.ts'
import { predict, investigate, splitClue, finishPuzzle } from '../src/inquiry.ts'
import { isWinningBoard, exampleBoard, solveCenter } from '../src/rules.ts'
const read = (n) => JSON.parse(readFileSync('sudari-spec/data/' + n + '.json', 'utf8'))
const { list } = campaign(read('missions'), read('teaching'))
const mem = () => ({
  text: null,
  getItem() {
    return this.text
  },
  setItem(k, v) {
    this.text = v
  },
})
test('다른 탭에서 쓰거나 초기화한 뒤에는 오래된 스냅샷을 거절한다', () => {
  const db = mem(),
    old = new StudentStore(list, false, db),
    fresh = new StudentStore(list, false, db)
  old.open(list[3], 'solo')
  fresh.open(list[8], 'pair')
  assert(fresh.save())
  assert(!old.save())
  assert(old.stale)
  const old2 = new StudentStore(list, false, db)
  assert(fresh.clear())
  const cleared = db.text
  old2.data.settings.sound = true
  assert(!old2.save())
  assert.equal(db.text, cleared)
})
test('전체 백업 검증과 복원, 잘못된 파일 및 저장 실패 시 원래 판 유지', () => {
  const db = mem(),
    store = new StudentStore(list, false, db)
  const p = store.open(list[3], 'pair')
  p.board[1] = 4
  p.twoChoices = 1
  assert(store.save())
  const asFile = () => JSON.stringify({ kind: 'sudari-save', version: 1, data: store.data })
  const good = inspectBackup(asFile(), list)
  assert.throws(() => inspectBackup(JSON.stringify(store.exportActivity()), list))
  p.board[0] = 4
  assert.throws(() => inspectBackup(asFile(), list))
  p.board[0] = null
  assert(store.clear())
  assert(store.restore(good))
  const latest = new StudentStore(list, false, db)
  assert.deepEqual(latest.data.recordsByMode.pair['04'].board, p.board)
  const keep = JSON.stringify(latest.data)
  db.setItem = () => {
    throw Error('full')
  }
  assert(!latest.restore(good))
  assert.equal(JSON.stringify(latest.data), keep)
})
test('링크에는 수업 순서와 모드만 포함하고 중복·잘못된 번호는 거부한다', () => {
  const plan = { mode: 'pair', ids: ['04', '01', '60'] }
  const href = courseUrl(plan, 'https://example.org/Math-Bridge/?guest=1#teacher/60')
  assert.equal(href, 'https://example.org/Math-Bridge/?course=pair.04.01.60#home')
  assert.deepEqual(parseCourse(new URL(href).searchParams.get('course'), list), plan)
  for (const v of ['pair', 'solo.00', 'pair.01.01', 'teacher.04', 'solo.70', 'solo.<b>'])
    assert.equal(parseCourse(v, list), undefined)
})
test('60개 다리의 예측·탐정·짝 단서와 360개 마무리 판 검산', () => {
  for (const m of list) {
    const b = exampleBoard(m),
      q = predict(m, b)
    if (q) {
      assert(isWinningBoard(m, q.after))
      assert.notEqual(q.center, b[1])
    }
    const clue = splitClue(m)
    assert.deepEqual(
      clue.first.filter((n) => clue.second.includes(n)),
      [clue.board[1]],
    )
    for (let i = 0; i < 6; i++) {
      const t = investigate(m, i)
      assert.deepEqual(t.solution, solveCenter(t.m, t.c))
      const end = finishPuzzle(m, i)
      for (const j of end.hidden) end.put(j, end.original[j])
      end.act('quiz-check')
      assert.equal(end.stage, 'won')
    }
  }
  assert.equal(predict(list[3], [3, 4, 5, 2, 6]).answer, 0)
})
