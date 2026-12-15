import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { campaign } from '../src/catalog.ts'
import { variations, trayFor } from '../src/journey.ts'
import { isWinningBoard } from '../src/rules.ts'
import { fresh } from '../src/progress.ts'
import { narration } from '../src/narration.ts'
import { solutions, lastSpace, twoChoices, guidedClue } from '../src/coaching.ts'
import { Riddle } from '../src/riddle.ts'
const read = (n) => JSON.parse(readFileSync('sudari-spec/data/' + n + '.json', 'utf8'))
const { list } = campaign(read('missions'), read('teaching'))
const all = list.flatMap((m) => [m, ...variations(m)])
test('60개 기본판과 360개 연습판에 쓰이는 한국어 안내 73종이 모두 다르다', () => {
  assert.equal(all.length, 420)
  const phrases = new Map()
  for (const m of all)
    for (const axis of ['horizontal', 'vertical']) {
      const k = axis[0] + '-' + m[axis] + '.mp3'
      const text = narration(axis, m[axis])
      assert.doesNotMatch(text, /undefined|NaN/)
      phrases.set(k, text)
    }
  assert.equal(phrases.size, 73)
  assert.equal(new Set(phrases.values()).size, 73)
  assert.deepEqual(readdirSync('src/voice').sort(), [...phrases.keys()].sort())
  const hashes = new Set()
  for (const name of phrases.keys()) {
    const b = readFileSync('src/voice/' + name)
    assert(b.length > 6000 && b[0] === 255 && (b[1] & 224) === 224, name)
    hashes.add(createHash('sha256').update(b).digest('hex'))
  }
  assert.equal(hashes.size, 73)
})
test('두 수 힌트는 420개 판의 쉬운 선택지와 재도전 제한, 이미 놓인 숫자를 지킨다', () => {
  for (const m of all) {
    const rows = solutions(m)
    assert(rows.length && rows.every((row) => isWinningBoard(m, row)), m.id)
    for (const easy of [true, false]) {
      const p = fresh(m)
      const tray = trayFor(m, p, easy)
      const goal = rows.find((row) => row.every((v) => tray.includes(v)))
      assert(goal)
      p.board = goal.slice()
      assert.equal(twoChoices(m, p, tray), undefined)
      assert.equal(lastSpace(p.board), null)
      for (const i of [0, 2, 3, 4, 1]) {
        if (i === 1 && m.lockedCenter !== null) continue
        p.board[i] = null
        const prev = structuredClone(p),
          choice = twoChoices(m, p, tray)
        assert(choice, m.id)
        assert.deepEqual(p, prev)
        assert.equal(new Set(choice.choices).size, 2)
        assert(choice.choices.every((v) => tray.includes(v)))
        assert(p.board[choice.slot] === null)
        assert(choice.choices.some((v) => choice.valid.includes(v)))
        for (const v of choice.valid)
          assert(
            rows.some(
              (row) =>
                row[choice.slot] === v &&
                row.every((x, j) => tray.includes(x) && (p.board[j] === null || p.board[j] === x)),
            ),
          )
        assert.equal(lastSpace(p.board), i === 0 ? 0 : null)
      }
    }
    if (m.allowNewCenter && rows.some((row) => row[1] !== rows[0][1])) {
      const p = { ...fresh(m), first: rows[0], phase: 'retry', board: rows[0].slice() }
      const choice = twoChoices(m, p, m.tiles)
      assert(choice)
      if (choice.slot === 1) assert(!choice.choices.includes(p.first[1]))
    }
  }
  const p = { ...fresh(list[3]), board: [3, 4, null, 2, null] }
  assert.match(guidedClue(list[3], p, 'horizontal'), /3 \+ 4 \+ \? = 12/)
  assert.match(guidedClue(list[3], p, 'vertical'), /2만큼/)
})
test('짝 문제는 고정 칸과 원래 기록을 보호하고 한두 칸만 숨기며 다른 정답도 인정한다', () => {
  for (const m of all) {
    const original = solutions(m)[0].slice()
    const q = new Riddle(m, original)
    q.act('quiz-pass')
    assert.equal(q.stage, 'hide')
    if (m.lockedCenter !== null) {
      q.act('quiz-spot-1')
      assert.deepEqual(q.hidden, [])
    }
    for (const hidden of [[0], [2, 4]]) {
      for (const i of hidden) q.act('quiz-spot-' + i)
      if (hidden.length === 2) q.act('quiz-spot-3')
      assert.deepEqual(q.hidden, hidden)
      q.act('quiz-pass')
      for (const i of hidden) {
        q.act('quiz-spot-' + i)
        q.act('quiz-value-' + original[i])
      }
      q.act('quiz-check')
      assert.equal(q.stage, 'won')
      q.act('quiz-again')
      assert.deepEqual(q.board, original)
      assert.deepEqual(original, solutions(m)[0])
    }
  }
  const q = new Riddle(list[3], [3, 4, 5, 2, 6])
  for (const a of ['spot-0', 'spot-2', 'pass', 'value-5', 'spot-0', 'value-3', 'check']) q.act('quiz-' + a)
  assert.equal(q.stage, 'won')
  assert.match(q.note, /다른 방법/)
})
