import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { campaign } from '../src/catalog.ts'
import { exampleBoard, isWinningBoard, axes, fits } from '../src/rules.ts'
import { variations } from '../src/journey.ts'
import { solutions } from '../src/coaching.ts'
import { fresh } from '../src/progress.ts'
import { Extra, centers, challenge, daily, dayNumber } from '../src/extra-games.ts'
import { previewAt, sample, nextLine, places, completed, suggestSpace } from '../src/lesson.ts'
const read = (n) => JSON.parse(readFileSync('sudari-spec/data/' + n + '.json', 'utf8'))
const { list } = campaign(read('missions'), read('teaching'))
const all = list.flatMap((m) => [m, ...variations(m)])
test('420개 판의 움직이는 예시가 해당 규칙에 맞고 본판 숫자를 그대로 알려 주지 않는다', () => {
  let different = 0
  for (const m of all)
    for (const a of axes) {
      const seq = sample(m, a)
      assert.equal(seq.length, 3)
      assert(fits(m[a], seq), m.id + ' ' + m[a])
      if (
        !solutions(m).some(
          (row) =>
            places(a)
              .map((i) => row[i])
              .join() === seq.join(),
        )
      )
        different++
    }
  assert.equal(different, all.length * 2)
})
test('두 줄 순서, 선택·교환 미리보기, 고정 칸 보호와 원본 보존', () => {
  const m = list[3],
    b = [3, 4, null, 2, null]
  assert.equal(suggestSpace(m, b), 2)
  assert.equal(nextLine(m, b), 'horizontal')
  assert.match(previewAt(m, b, 5, 2, true), /현재 12/)
  assert.doesNotMatch(previewAt(m, b, 5, 2, false), /현재/)
  assert.match(previewAt(m, b, 2, 1, true), /3 \+ 2 .*\n세로 4/)
  assert.deepEqual(b, [3, 4, null, 2, null])
  assert.equal(nextLine(m, [3, 4, 5, 2, null]), 'vertical')
  assert(completed(m, [3, 4, 5, 2, 7], 'horizontal'))
  assert.equal(nextLine(m, [3, 4, 5, 2, 6]), undefined)
  assert.equal(previewAt(list[0], fresh(list[0]).board, 2, 1, true), '')
})
function finish(g) {
  if (g.repair) {
    assert(!isWinningBoard(g.m, g.board))
    const diff = g.hidden.filter((i) => g.board[i] !== g.original[i])
    assert.equal(diff.length, g.single ? 1 : 2)
    for (const i of diff) g.act('quiz-spot-' + i)
    if (g.single) g.act('quiz-value-' + g.original[diff[0]])
  } else {
    for (const i of g.hidden) {
      g.act('quiz-spot-' + i)
      g.act('quiz-value-' + g.original[i])
    }
  }
  g.act('quiz-check')
  assert.equal(g.stage, 'won', g.m.id + ' ' + g.kind)
}
test('수달 선생님은 실제 오답으로 시작하며 420개 판에서 고치기와 다시 놓기가 된다', () => {
  for (const m of all) {
    const original = exampleBoard(m),
      snapshot = original.slice()
    const g = new Extra(m, original, 'repair')
    assert.equal(g.board[1], g.original[1])
    const b = g.board.slice()
    g.act('quiz-spot-0')
    g.act('quiz-spot-2')
    g.act('quiz-reset')
    assert.deepEqual(g.board, b)
    finish(g)
    assert.deepEqual(original, snapshot)
  }
})
test('가운데 후보는 가능한 수만 보여주고 가운데를 그대로 두고 풀 수 있다', () => {
  assert.deepEqual(centers(list[3]), [3, 4, 5])
  for (const m of all) {
    assert.equal(challenge(m, -1), undefined)
    for (const n of centers(m)) {
      const g = challenge(m, n)
      assert.equal(g.board[1], n)
      g.act('quiz-spot-1')
      assert.equal(g.board[1], n)
      finish(g)
    }
  }
})
test('오늘의 모험은 같은 날 같은 진도에서 재현되고 본판 기록을 바꾸지 않는다', () => {
  assert.equal(dayNumber(new Date(2026, 11, 16, 23, 59)), 20261216)
  const records = {}
  for (let i = 0; i <= list.length; i++) {
    const snapshot = structuredClone(records)
    const games = daily(list, records, i % 3, 20261216 + i)
    assert.deepEqual(
      games.map((g) => g.round),
      [1, 2, 3],
    )
    assert.equal(games[0].hidden.length, 1)
    assert.equal(games[1].hidden.length, 2 + (i % 3))
    assert.deepEqual(
      games.map((g) => g.board),
      daily(list, records, i % 3, 20261216 + i).map((g) => g.board),
    )
    games.forEach(finish)
    assert.deepEqual(records, snapshot)
    if (list[i]) records[list[i].id] = { ...fresh(list[i]), first: exampleBoard(list[i]) }
  }
})
