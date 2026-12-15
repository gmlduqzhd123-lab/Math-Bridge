import { Riddle } from './riddle.ts'
import { solutions } from './coaching.ts'
import { type Mission, type Solution, exampleBoard, isWinningBoard } from './rules.ts'
import { type Progress } from './progress.ts'
import { variations, type Difficulty } from './journey.ts'

export function centers(m: Mission) {
  return [...new Set(solutions(m).map((row) => row[1]))].sort((a, b) => a - b)
}
export function dayNumber(d = new Date()) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
}
function rotated<T>(items: T[], n: number) {
  const start = n % items.length
  return items.slice(start).concat(items.slice(0, start))
}
export type ExtraGame = 'center' | 'repair' | 'warm' | 'level' | 'special'
// All side games run on a copy. Only the completion stamp goes into the student store.
export class Extra extends Riddle {
  kind: ExtraGame
  start: Solution
  get repair() {
    return this.kind === 'repair' || this.kind === 'special'
  }
  single = false
  get choices() {
    return this.repair && !this.single ? [] : super.choices
  }
  get round() {
    return ['warm', 'level', 'special'].indexOf(this.kind) + 1
  }
  get headline() {
    if (this.kind === 'repair') return '수달 선생님'
    if (this.kind === 'center') return '가운데 ' + this.original[1] + ' 도전'
    return this.round + '/3 · ' + ['첫걸음', '한 걸음 더', '수달 선생님'][this.round - 1]
  }
  constructor(m: Mission, solution: Solution, kind: ExtraGame, seed = 0, count = 1) {
    super(m, solution)
    this.stage = 'solve'
    this.kind = kind
    this.start = this.original.slice()
    if (this.repair) {
      this.hidden = [0, 2, 3, 4]
      const pairs = [
        [0, 3],
        [2, 4],
        [0, 4],
        [2, 3],
        [0, 2],
        [3, 4],
      ]
      pairsLoop: for (const row of [solution, ...solutions(m)])
        for (const [a, b] of rotated(pairs, seed)) {
          const t = row.slice()
          ;[t[a], t[b]] = [t[b], t[a]]
          if (!isWinningBoard(m, t.slice())) {
            this.start = t
            this.original = row.slice()
            break pairsLoop
          }
        }
      if (isWinningBoard(m, this.start.slice())) {
        // Some factor puzzles accept every permutation of the same five numbers.
        this.single = true
        replace: for (const i of this.hidden)
          for (const value of m.tiles) {
            if (solution.includes(value)) continue
            const t = solution.slice()
            t[i] = value
            if (!isWinningBoard(m, t.slice())) {
              this.start = t
              break replace
            }
          }
        if (isWinningBoard(m, this.start.slice())) throw Error('고칠 수 있는 판이 필요해요.')
      }
      this.board = this.start.slice()
    } else {
      this.hidden = kind === 'center' ? [0, 2, 3, 4] : rotated([4, 0, 2, 3], seed).slice(0, count)
      this.hidden.forEach((i) => (this.board[i] = null))
    }
    this.note = this.instruction
  }
  get instruction() {
    if (this.single) return '가운데 말고 틀린 수 하나를 눌러 바꿔 줘!'
    if (this.repair) return '수달이 바꿔 놓은 두 수를 차례로 눌러 줘!'
    if (this.kind === 'center') return '가운데 수를 두고 나머지 네 칸을 채워 봐!'
    return this.hidden.length === 1 ? '빈칸에 들어갈 수를 눌러 줘!' : '빈칸을 누르고 어울리는 수를 골라 봐!'
  }
  override act(a: string) {
    if (this.stage !== 'solve') return
    if (this.repair && !this.single && a.startsWith('quiz-spot-')) {
      const i = Number(a.split('-')[2])
      if (!this.hidden.includes(i)) return
      if (this.target === null) {
        this.target = i
        this.note = '바꿀 짝을 골라 줘!'
        return
      }
      const j = this.target
      ;[this.board[i], this.board[j]] = [this.board[j], this.board[i]]
      this.target = null
      this.note = i === j ? this.instruction : '두 줄을 살피고 다리 확인을 눌러 줘!'
      return
    }
    super.act(a)
    if (a === 'quiz-reset') {
      if (this.repair) this.board = this.start.slice()
      this.note = this.instruction
    }
    if (a === 'quiz-check') {
      this.target = this.pick = null
      if (!this.board.includes(null))
        this.note = isWinningBoard(this.m, this.board.slice())
          ? this.repair
            ? '고마워, 선생님! 덕분에 다리를 건넜어!'
            : this.kind === 'center'
              ? '네가 고른 수로 새 다리를 만들었어!'
              : '좋아! 다음 다리도 이어 보자.'
          : this.repair
            ? '다시 놓고 가로와 세로를 살펴볼까?'
            : this.note
    }
  }
}
export function challenge(m: Mission, center: number) {
  const row = solutions(m).find((b) => b[1] === center)
  return row ? new Extra(m, row, 'center') : undefined
}
export function daily(
  list: Mission[],
  records: Record<string, Progress>,
  difficulty: Difficulty,
  stamp: number,
) {
  const recent = list.find((m) => !records[m.id]?.first)
  const current = recent ?? list[stamp % list.length]
  const easy = list[stamp % 2],
    v = variations(current)[stamp % 6]
  const special =
    list[(stamp + Math.floor(stamp / 100)) % Math.min(list.length, Math.max(4, Number(current.id)))]
  return [
    new Extra(easy, exampleBoard(easy), 'warm', stamp),
    new Extra(v, exampleBoard(v), 'level', stamp, difficulty + 2),
    new Extra(special, exampleBoard(special), 'special', stamp),
  ]
}
