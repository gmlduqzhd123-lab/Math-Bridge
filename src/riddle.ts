import { difference, praise } from './answers.ts'
import { positions } from './board.ts'
import { axes, isWinningBoard, fits, line, type Mission, type Board, type Solution } from './rules.ts'
import { label, axisLabel } from './content.ts'
import { btn } from './controls.ts'

// Shared-device mini game. All edits are confined to this disposable copy.
export class Riddle {
  m: Mission
  original: Solution
  board: Board
  hidden: number[] = []
  target: number | null = null
  pick: number | null = null
  stage: 'hide' | 'solve' | 'won' = 'hide'
  note = ''
  constructor(m: Mission, source: Board) {
    if (!isWinningBoard(m, source)) throw new Error('완성된 다리가 필요해요.')
    this.m = m
    this.original = source.slice()
    this.board = source.slice()
  }
  get choices() {
    return this.m.tiles.filter((v) => !this.board.includes(v)).sort((a, b) => a - b)
  }
  put(i: number, n: number) {
    if (!this.hidden.includes(i) || !this.choices.includes(n)) return
    this.board[i] = n
    this.pick = this.target = null
  }
  act(a: string) {
    this.note = ''
    const n = Number(a.split('-')[2])
    if (this.stage === 'hide') {
      if (a === 'quiz-pass' && this.hidden.length) {
        this.stage = 'solve'
        this.note = '친구에게 건네주세요. 어떤 수가 들어갈까요?'
      } else if (
        a.startsWith('quiz-spot-') &&
        Number.isInteger(n) &&
        n >= 0 &&
        n < 5 &&
        !(n === 1 && this.m.lockedCenter !== null)
      ) {
        if (this.hidden.includes(n)) {
          this.hidden = this.hidden.filter((i) => i !== n)
          this.board[n] = this.original[n]
        } else if (this.hidden.length < 2) {
          this.hidden.push(n)
          this.board[n] = null
        } else this.note = '두 칸까지 숨겨요. ?를 누르면 다시 보여요.'
      }
    } else if (this.stage === 'solve') {
      if (a.startsWith('quiz-spot-') && this.hidden.includes(n)) {
        if (this.pick !== null) this.put(n, this.pick)
        else if (this.board[n] !== null) {
          this.board[n] = null
          this.target = n
        } else this.target = this.target === n ? null : n
      } else if (a.startsWith('quiz-value-') && this.choices.includes(n)) {
        const gaps = this.hidden.filter((i) => this.board[i] === null)
        const to = this.target ?? (gaps.length === 1 ? gaps[0] : null)
        if (to !== null) this.put(to, n)
        else this.pick = this.pick === n ? null : n
      } else if (a === 'quiz-reset') {
        this.hidden.forEach((i) => (this.board[i] = null))
        this.pick = this.target = null
      } else if (a === 'quiz-check' && !this.board.includes(null)) {
        if (isWinningBoard(this.m, this.board.slice())) {
          this.stage = 'won'
          this.note = this.board.some((v, i) => v !== this.original[i])
            ? '다른 방법도 찾았어! 둘 다 정답이야.'
            : '두 친구가 힘을 합쳐 다리를 이었어!'
        } else {
          const wrong = axes.filter((k) => !fits(this.m[k], line(this.board as Solution, k)))
          this.note =
            wrong.length === 1
              ? axisLabel(wrong[0]) + '만 다시 볼까? 놓은 수를 누르면 뺄 수 있어.'
              : '놓은 수를 눌러서 다시 골라 봐!'
        }
      }
    } else if (a === 'quiz-again') {
      this.board = this.original.slice()
      this.hidden = []
      this.stage = 'hide'
      this.target = this.pick = null
    }
  }
}
// Work on a disposable copy so a new arrangement never overwrites the scored board.
export class AnotherWay extends Riddle {
  constructor(m: Mission, source: Solution) {
    super(m, source)
    this.stage = 'solve'
    this.hidden = [0, 1, 2, 3, 4].filter((i) => i !== 1 || m.lockedCenter === null)
    this.note = '바꿀 칸을 눌러 비운 다음 다른 수를 놓아 봐!'
  }
  override act(a: string) {
    if (a === 'quiz-reset') {
      this.board = this.original.slice()
      this.target = this.pick = null
      this.note = '처음 만든 다리로 돌아왔어.'
      return
    }
    if (a === 'quiz-check' && difference(this.original, this.board as Solution) === 'same') {
      this.note = praise(this.original, this.original)
      return
    }
    super.act(a)
    if (this.stage === 'won') this.note = praise(this.original, this.board as Solution)
  }
}
export function riddleView(q: Riddle, finish?: string, swap = false, simple = false) {
  const creating = q.stage === 'hide',
    won = q.stage === 'won'
  const rules = axes
    .map((k) => `<span>${axisLabel(k)} ${label(q.m[k], k === 'vertical', simple)}</span>`)
    .join('')
  const cells = q.board
    .map((v, i) => {
      const change = creating ? !(i === 1 && q.m.lockedCenter !== null) : !won && q.hidden.includes(i)
      const active = q.target === i || (creating && v === null)
      const cls = `mystery pos${i} ${change ? 'editable' : ''} ${v === null ? 'masked' : ''} ${active ? 'active' : ''}`
      const face = v === null ? '?' : String(v)
      return change
        ? btn(
            'quiz-spot-' + i,
            face,
            cls,
            positions[i] +
              ' ' +
              (v ?? '물음표') +
              ' ' +
              (creating
                ? v === null
                  ? '다시 보이기'
                  : '숨기기'
                : v === null
                  ? '빈칸'
                  : swap
                    ? '바꿀 수 선택'
                    : '다시 고르기'),
            `aria-pressed="${active}"`,
          )
        : `<span class="${cls}">${face}</span>`
    })
    .join('')
  const pickers =
    !creating && !won
      ? q.choices
          .map((n) =>
            btn(
              'quiz-value-' + n,
              String(n),
              'choice ' + (q.pick === n ? 'active' : ''),
              '숫자 ' + n,
              `aria-pressed="${q.pick === n}"`,
            ),
          )
          .join('')
      : ''
  const footer = creating
    ? btn('quiz-pass', '친구에게 건네기', 'honey', '', q.hidden.length ? '' : 'disabled')
    : won
      ? (finish ?? btn('quiz-again', '역할 바꾸기', 'teal') + btn('close', '함께 끝내기', 'honey'))
      : btn('quiz-reset', '다시 놓기', 'cream') +
        btn('quiz-check', '다리 확인', 'honey', '', q.board.includes(null) ? 'disabled' : '')
  const text =
    q.note ||
    (creating
      ? '숫자를 한두 개 눌러서 숨겨요.'
      : q.pick !== null
        ? '채울 칸을 눌러요.'
        : q.board.includes(null)
          ? '물음표와 숫자를 눌러요.'
          : '다리 확인을 눌러 봐요!')
  return {
    title: creating ? '짝에게 문제 내기' : won ? '짝과 함께 성공!' : '숨은 수 찾기',
    text,
    html: `<div class="quiz-rules">${rules}</div><div class="quiz-grid">${cells}</div>
    ${pickers ? `<div class="quiz-picks">${pickers}</div>` : ''}
    <p class="quiz-note" role="status">${text}</p><div class="actions">${footer}</div>`,
  }
}
