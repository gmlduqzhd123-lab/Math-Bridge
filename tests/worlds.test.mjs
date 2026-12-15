import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { campaign, size, worldOf, worlds, flagCount, challengeOf } from '../src/catalog.ts'
import { isWinningBoard, solveCenter, validBoard, exampleBoard } from '../src/rules.ts'
import { equation, label, hint2 } from '../src/content.ts'
import { thinking, changes } from '../src/learning.ts'
import { initial } from '../src/board.ts'
import { fresh, submit, startAttempt } from '../src/progress.ts'
import { StudentStore, key } from '../src/storage.ts'
import { badges } from '../src/adventure.ts'

const read = (name) => JSON.parse(readFileSync('sudari-spec/data/' + name + '.json', 'utf8'))
const { list, notes } = campaign(read('missions'), read('teaching'))
const check = (rule, x, y, z) => {
  const k = Number(rule.slice(1))
  switch (rule[0]) {
    case 'A':
      return z - x === y
    case 'X':
      return y + z === x
    case 'M':
      return z / x === y
    case 'Q':
      return x / y === z
    case 'G':
      return z / x === 4 && y / x === 2
    case 'D':
      return x + k === y && x + 2 * k === z
    case 'R':
      return z + k === y && z + 2 * k === x
    case 'F':
      return [x, y, z].every((v) => Number.isInteger(k / v))
    case 'B':
      return [x, y, z].every((v) => Number.isInteger(v / k))
    case 'S':
      return k - y === x + z
    default:
      throw Error(rule)
  }
}
test('60개 미션의 모든 순열을 독립 판정과 대조하고 문제 유형별 조건을 확인한다', () => {
  let total = 0,
    wins = 0,
    flags = 0
  assert.equal(list.length, 60)
  assert.equal(new Set(list.flatMap((m) => [m.horizontal[0], m.vertical[0]])).size, 10)
  assert.equal(new Set(list.map(challengeOf)).size, 6)
  for (const [i, w] of worlds.entries()) {
    const group = list.filter((m) => worldOf(m.id) === i)
    assert.equal(group.length, size)
    assert.equal(group.filter((m) => m.allowNewCenter).length, w.flags)
    assert.equal(challengeOf(group.at(-1)), 'final')
  }
  for (const m of list) {
    const answers = []
    function enumerate(b) {
      if (b.length === 5) {
        total++
        const [l, c, r, u, d] = b
        const expected =
          (m.lockedCenter === null || c === m.lockedCenter) &&
          check(m.horizontal, l, c, r) &&
          check(m.vertical, u, c, d)
        assert.equal(isWinningBoard(m, b), expected, m.id + ' ' + b)
        if (expected) {
          wins++
          answers.push(b)
        }
        return
      }
      for (const t of m.tiles) if (!b.includes(t)) enumerate([...b, t])
    }
    enumerate([])
    assert(answers.length > 0)
    const centers = [...new Set(answers.map((b) => b[1]))].sort((a, b) => a - b)
    assert.deepEqual(
      m.tiles.filter((t) => solveCenter(m, t)),
      centers,
    )
    assert.equal(centers.length > 1, m.allowNewCenter)
    if (m.allowNewCenter) flags++
    const shown = exampleBoard(m)
    assert(isWinningBoard(m, shown))
    if (m.challenge) assert.equal(m.hintAxes.length, 2)
    const start = initial(m)
    assert(validBoard(m, start))
    assert(!isWinningBoard(m, start))
    if (m.challenge === 'spare') {
      assert.equal(m.tiles.length, 6)
      assert.equal(m.tiles.filter((t) => answers.every((b) => !b.includes(t))).length, 1)
    }
    if (m.challenge === 'restore') {
      const swaps = answers.filter(
        (a) => a.every((v) => start.includes(v)) && a.filter((v, i) => v !== start[i]).length === 2,
      )
      assert.equal(swaps.length, 1)
      assert.deepEqual(shown, swaps[0])
    }
    if (m.challenge === 'fill') {
      assert.equal(start.filter((v) => v === null).length, 2)
      assert(start.every((v, i) => v === null || v === shown[i]))
    }
    if (m.challenge === 'switch') {
      const prev = list[Number(m.id) - 2]
      assert.equal(prev.horizontal, m.horizontal)
      assert.deepEqual(prev.tiles, m.tiles)
      assert(isWinningBoard(prev, start))
      assert(answers.every((b) => !isWinningBoard(prev, b)))
    }
    for (const [rule, axis] of [
      [m.horizontal, false],
      [m.vertical, true],
    ]) {
      const b = answers[0]
      assert.doesNotMatch(label(rule, axis) + equation(rule, axis ? [b[3], b[1], b[4]] : b), /NaN|undefined/)
    }
    const p = fresh(m)
    assert(notes[m.id].hint1 && notes[m.id].teacherNote && hint2(m, p, notes[m.id]))
    if (Number(m.id) > 12) assert(m.response)
    for (const b of [start, ...answers]) {
      assert.doesNotMatch(thinking(m, b, 1) + thinking(m, b, 2), /undefined|null|NaN|Infinity/)
    }
    if (m.allowNewCenter)
      assert.doesNotMatch(changes(m, answers[0], answers.at(-1), 2), /undefined|null|NaN|Infinity/)
  }
  console.log('전체 배치', total, '정답', wins, '깃발', flags)
  assert.equal(flags, flagCount)
})
test('이전 12개 기록에서 60개로 확장하고 월드별 배지와 실제 직전 판을 보존한다', () => {
  const storage = {
    getItem() {
      return this.text ?? null
    },
    setItem(k, v) {
      assert.equal(k, key)
      this.text = v
    },
  }
  const original = new StudentStore(list.slice(0, size), false, storage)
  for (const m of list.slice(0, size)) {
    const p = original.open(m, 'pair')
    p.board = m.tiles.map((t) => solveCenter(m, t)).find(Boolean)
    assert.equal(submit(m, p), 'success')
  }
  original.save()
  const upgraded = new StudentStore(list, true, storage)
  assert.deepEqual(upgraded.data, original.data)
  for (const m of list) {
    const p = upgraded.open(m, 'pair')
    const answers = m.tiles.map((t) => solveCenter(m, t)).filter(Boolean)
    if (m.previous) {
      const preceding = upgraded.data.recordsByMode.pair[String(Number(m.id) - 1)]
      assert.deepEqual(p.board, preceding.first)
      p.board.fill(null)
      startAttempt(m, p, 'play')
      assert.deepEqual(p.board, preceding.first)
    }
    if (!p.first) {
      p.board = answers.at(-1)
      assert.equal(submit(m, p), 'success')
    }
    if (m.allowNewCenter) {
      startAttempt(m, p, 'retry')
      p.board = answers.find((b) => b[1] !== p.first[1])
      assert.equal(submit(m, p), 'success')
    }
  }
  upgraded.save()
  const loaded = new StudentStore(list, true, storage)
  assert.deepEqual(loaded.data, upgraded.data)
  assert.equal(loaded.problem, false)
  for (let i = 0; i < 5; i++) {
    assert(badges(loaded.data.recordsByMode.pair, i).every((b) => b.done))
    assert(badges(loaded.data.recordsByMode.solo, i).every((b) => !b.done))
  }
  assert.equal(loaded.exportActivity().activities.length, 60)
  assert.doesNotMatch(JSON.stringify(loaded.exportActivity()), /source|undo|turn|teacherNote/)
})
