import { solutions } from './coaching.ts'
import { btn } from './controls.ts'
import { label, equation } from './content.ts'
import { variations } from './journey.ts'
import { Extra, centers } from './extra-games.ts'
import { riddleView } from './riddle.ts'
import { axes, exampleBoard, line, solveCenter, fits, type Mission, type Solution } from './rules.ts'
import type { Progress } from './progress.ts'
import { positions } from './board.ts'
type Show = (title: string, body: string, cls?: string, target?: string) => void
const row = (m: Mission, b: Solution) =>
  axes
    .map(
      (k) =>
        '<p class="clue-card">' +
        (k === 'horizontal' ? '가로 ' : '세로 ') +
        equation(m[k], line(b, k)) +
        '</p>',
    )
    .join('')
const bar = (...items: string[]) => '<div class="actions">' + items.join('') + '</div>'
export function predict(m: Mission, b: Solution) {
  const key = axes.find((k) => m[k].startsWith('S'))
  const c = centers(m)
    .filter((n) => n !== b[1])
    .sort((a, d) => Math.abs(a - b[1]) - Math.abs(d - b[1]) || a - d)[0]
  if (!key || !c) return
  const after = solveCenter(m, c)!
  const delta = b[1] - c
  const target = Number(m[key].slice(1))
  const direction = key === 'horizontal' ? '양옆' : '위아래'
  return {
    before: b[1],
    center: c,
    after,
    answer: delta > 0 ? 0 : 2,
    question:
      (key === 'horizontal' ? '가로' : '세로') +
      ' 합은 ' +
      target +
      ' 그대로야. 가운데를 ' +
      b[1] +
      '에서 ' +
      c +
      '로 바꾸면 ' +
      direction +
      '의 합은?',
    reason:
      direction +
      '의 합은 ' +
      (target - b[1]) +
      '에서 ' +
      (target - c) +
      '이 돼. 가운데가 바뀐 만큼 반대로 움직여!',
    amount: Math.abs(delta),
  }
}
export function whyNot(m: Mission, c: number, simple = false) {
  for (const k of axes) {
    const pool = m.tiles.filter((v) => v !== c)
    if (!pool.some((x) => pool.some((z) => x !== z && fits(m[k], [x, c, z]))))
      return (
        (k === 'horizontal' ? '가로 ' : '세로 ') +
        label(m[k], k === 'vertical', simple) +
        ' 규칙에 맞는 두 수를 만들 수 없어.'
      )
  }
  return '두 줄에 같은 숫자 타일을 또 써야 해. 타일은 한 번씩만 쓸 수 있어.'
}
export function investigate(source: Mission, seed: number) {
  const m =
    [source, ...variations(source)].find(
      (x) => x.lockedCenter === null && x.tiles.some((n) => !solveCenter(x, n)),
    ) ?? source
  const no = m.tiles.filter((n) => !solveCenter(m, n))
  const yes = centers(m)
  const pool = seed % 2 && no.length ? no : yes
  const c = pool[Math.floor(seed / 2) % pool.length]
  return { m, c, solution: solveCenter(m, c) }
}
export function splitClue(m: Mission) {
  const board = exampleBoard(m)
  // Each child gets two numbers from one line. Only the shared number occurs on both cards.
  return {
    board,
    first: [board[0], board[1]].sort((a, b) => a - b),
    second: [board[1], board[4]].sort((a, b) => a - b),
  }
}
export function finishPuzzle(m: Mission, index: number) {
  const variants = variations(m)
  const task = variants[index % variants.length]
  const q = new Extra(task, exampleBoard(task), 'level', index, 3)
  q.note = '새 숫자로 두 규칙을 맞춰 봐!'
  return q
}
export class Inquiry {
  private round = 0
  private puzzle?: Extra
  private helped = false
  private caseIndex = 1
  private caseData?: ReturnType<typeof investigate>
  handle(a: string, m: Mission, p: Progress, pair: boolean, show: Show, save: () => void, simple = false) {
    if (!a.startsWith('study-') && !(a.startsWith('quiz-') && this.puzzle)) return false
    const done = btn('close', '마치기', 'honey')
    const b = p.board as Solution
    if (a === 'study-menu') {
      const prediction = predict(m, b)
      show(
        '생각 놀이터',
        '<p>기존 다리와 깃발은 그대로 두고 새롭게 도전해 봐!</p>' +
          bar(
            prediction ? btn('study-predict', '수달의 예측 도전', 'teal') : '',
            btn('study-detect', '수학 탐정', 'teal'),
            pair ? btn('study-first', '짝 단서 맞추기', 'teal') : '',
            btn('study-exit', '마무리 다리', 'honey'),
          ),
        'study-panel',
      )
    } else if (a.startsWith('study-predict')) {
      const q = predict(m, b)
      if (!q) return true
      const picked = Number(a.split('-')[2])
      const choices = [q.amount + ' 커져', '같아', q.amount + ' 작아져']
      show(
        '수달의 예측 도전',
        '<p>' +
          q.question +
          '</p>' +
          (Number.isNaN(picked)
            ? bar(...choices.map((s, i) => btn('study-predict-' + i, s, 'teal')))
            : '<strong>' +
              (picked === q.answer ? '맞았어!' : '함께 비교해 보자.') +
              '</strong><p>' +
              q.reason +
              '</p>' +
              row(m, q.after) +
              bar(done)),
        'study-panel',
      )
    } else if (a.startsWith('study-detect')) {
      if (a === 'study-detect') this.caseData = investigate(m, this.caseIndex++)
      const task = this.caseData!
      const { m: t, c, solution } = task
      const info =
        '<p>타일 한 장씩만 써서 가운데에 ' +
        c +
        ' 놓기, 가능할까?</p><div class="clue-card">' +
        t.tiles.join(' · ') +
        '</div><p>가로 ' +
        label(t.horizontal, false, simple) +
        '<br>세로 ' +
        label(t.vertical, true, simple) +
        '</p>'
      show(
        '수학 탐정',
        info +
          (a === 'study-detect'
            ? bar(btn('study-detect-yes', '가능해', 'teal'), btn('study-detect-no', '불가능해', 'cream'))
            : '<strong>' +
              (a.endsWith('yes') === !!solution ? '맞았어! ' : '다시 생각해 보자. ') +
              (solution ? '가능해.' : '불가능해.') +
              '</strong>' +
              (solution ? row(t, solution) : '<p>' + whyNot(t, c, simple) + '</p>') +
              bar(btn('study-detect', '한 번 더'), done)),
        'study-panel',
      )
    } else if (
      (pair && ['study-first', 'study-pass', 'study-second', 'study-match'].includes(a)) ||
      (pair && a.startsWith('study-join-'))
    ) {
      const { board, first, second } = splitClue(m)
      const firstTurn = a === 'study-first'
      const content =
        firstTurn || a === 'study-second'
          ? '<p>' +
            (firstTurn ? '1번 친구 · 가로' : '2번 친구 · 세로') +
            '에 쓰인 수 중 두 개야. 기억해 줘!</p><div class="clue-card">' +
            (firstTurn ? first : second).join(' 또는 ') +
            '</div>' +
            bar(
              firstTurn
                ? btn('study-pass', '가리고 건네기', 'honey')
                : btn('study-match', '가리고 함께 풀기', 'honey'),
            )
          : a === 'study-pass'
            ? '<p>두 번째 친구에게 건네주세요.</p>' + bar(btn('study-second', '내 단서 열기', 'honey'))
            : Number(a.split('-')[2]) === board[1]
              ? '<p>두 카드에 모두 있던 ' +
                board[1] +
                '! 두 줄이 함께 쓰는 가운데 수야.</p>' +
                row(m, board) +
                bar(done)
              : '<p>' +
                (a === 'study-match' ? '각자 기억한 수를 말해 봐.' : '다른 친구에게도 그 수가 있었을까?') +
                ' 두 카드에 모두 있던 수는?</p>' +
                bar(...m.tiles.map((v) => btn('study-join-' + v, String(v), 'teal'))) +
                bar(btn('study-first', '단서 다시 보기'))
      show('짝 단서 맞추기', content, 'study-panel')
    } else {
      if (a === 'study-exit') {
        this.puzzle = finishPuzzle(m, this.round++)
        this.helped = false
      }
      const q = this.puzzle
      if (!q) return false
      if (a === 'study-hint') {
        this.helped = true
        const best = solutions(q.m).find((r) => q.board.every((v, i) => v === null || r[i] === v))
        const i = q.board.indexOf(null)
        q.note =
          best && i !== -1
            ? positions[i] + ' 칸에 ' + best[i] + ' 놓기부터 해 보자.'
            : best
              ? '두 줄을 확인해 봐.'
              : '다시 놓기를 누르고 한 칸씩 채워 봐.'
      } else if (a.startsWith('quiz-')) q.act(a)
      const won = q.stage === 'won'
      if (a === 'quiz-check') {
        p.exitCheck = won ? (this.helped ? 'help' : 'solo') : 'retry'
        save()
      }
      if (won) q.note = this.helped ? '도움을 받아 해결했어요!' : '혼자서 해결했어요!'
      const view = riddleView(q, done, false, simple)
      show(
        '마무리 다리',
        view.html + (won ? '' : bar(btn('study-hint', '한 칸 도움', 'teal'))),
        'quiz-dialog',
        won ? 'close' : undefined,
      )
      if (won) this.puzzle = undefined
    }
    return true
  }
  reset() {
    this.puzzle = undefined
  }
}
