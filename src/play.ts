import { completed, nextLine } from './lesson.ts'
import { lastSpace } from './coaching.ts'
import { season } from './seasons.ts'
import { cardsFor } from './cards.ts'
import { profile, think } from './answers.ts'
import { openings, retryTip, type Difficulty } from './journey.ts'
import { challengeOf, worldOf, size } from './catalog.ts'
import { brief, growth } from './habitat.ts'
import { teacherBar, type Demo, revealBoard } from './teacher.ts'
import { thinking, expression } from './learning.ts'
import { puppet } from './otter.ts'
import { arrow, backdrop, bridge, flag, friend, icon, logo } from './art.ts'
import { positions } from './board.ts'
import { axisLabel, label, evaluate, operator, arithmetic } from './content.ts'
import { axes, line, solveCenter, type Axis, type Mission, type Solution } from './rules.ts'
import type { Progress } from './progress.ts'
import { btn } from './controls.ts'
export const soundBtn = (on: boolean) =>
  btn('sound', icon(on ? 'sound' : 'mute'), 'orb', on ? '소리 끄기' : '소리 켜기', `aria-pressed="${on}"`)
export interface PlayOptions {
  simpleWords: boolean
  sound: boolean
  streak: number
  selected: number | null
  destination: number | null
  difficulty: Difficulty
  buddy: number | null
  teacher: boolean
  demo?: Demo
  shade: number
  large: boolean
  clueIndex: number
  message: string
  crossing: boolean
  arrived: boolean
  zoneWin: boolean
  bridges: number
  reunion: boolean
  placed: boolean
  pair: boolean
  aid: number
  alternate: boolean
  quickSlot: number | null
  tip: string
  tipLevel: 1 | 2
  secret: boolean
  gift: number | null
  byLine: boolean
  hideFeedback: boolean
}
export const colors = ['sky', 'gold', 'sky', 'mint', 'mint']
export function play(m: Mission, p: Progress, o: PlayOptions) {
  const world = worldOf(m.id)
  const final = challengeOf(m) === 'final'
  const demo = o.demo
  const showing = demo && demo.reveal > 0
  const board = showing ? revealBoard(m, demo) : p.board
  const tray = (o.teacher ? m.tiles : cardsFor(m, p, o.difficulty)).slice().sort((a, b) => a - b)
  const complete = !board.includes(null)
  const retry = p.phase === 'retry'
  const changeCenter = retry && board[1] === p.first?.[1]
  const checkLabel = retry ? '깃발 도전' : '다리 확인'
  const onBoard = o.selected !== null && board.includes(o.selected)
  const report =
    !o.message && !showing && p.checked && !o.hideFeedback && !o.tip ? evaluate(m, board as Solution) : null
  const focusAxis = report?.filter((r) => !r.right)[o.clueIndex]?.axis
  const role = (axis: Axis) => {
    if (!o.pair) return ''
    const n = (axis === 'horizontal') !== retry ? 1 : 2
    if (o.secret) return `<small class="who">${n} 설명 · ${3 - n} 놓기</small>`
    const turn = o.alternate && n === (p.turn ?? (retry ? 2 : 1))
    return `<small class="who ${turn ? 'active' : ''}">${turn ? n + '번 차례' : axisLabel(axis) + ' 친구 ' + n}</small>`
  }
  const tipAxis = hintDirection(m, p, o.tipLevel)
  const last = !o.teacher ? lastSpace(board) : null
  const fresh = !retry && !p.undo.length && !p.checked
  const centerSet = o.placed && p.undo.length === 1 && board[1] !== null && p.undo[0][1] === null
  const guided = p.intro && o.difficulty !== 2 && p.phase === 'play' && fresh
  const firstStep =
    p.intro === 1 &&
    o.difficulty !== 2 &&
    p.phase === 'play' &&
    board[0] === 1 &&
    board[1] === 3 &&
    board[2] === 5 &&
    board[3] === 2
  const recent = p.undo.slice(-3)
  const repeat =
    recent.length === 3 &&
    !o.teacher &&
    !report &&
    !o.message &&
    !o.tip &&
    !o.crossing &&
    o.selected === null &&
    o.destination === null
      ? board.findIndex(
          (v, i) => v !== null && recent.every((row, j) => row[i] !== (recent[j + 1] ?? board)[i]),
        )
      : -1
  const baseTip =
    repeat >= 0
      ? '잠깐, 먼저 생각해 봐! ' + think(m, board, repeat)
      : !o.tip &&
          !o.message &&
          !o.crossing &&
          !report &&
          !o.teacher &&
          o.selected === null &&
          o.destination === null &&
          last !== null &&
          !firstStep
        ? think(m, board, last)
        : complete && o.quickSlot !== null && !report && !o.message && !o.tip && !o.crossing
          ? tray.some((n) => !board.includes(n))
            ? '다른 수를 누르면 마지막 칸이 바뀌어요.'
            : '좋아! 이제 다리 확인을 눌러 줘.'
          : firstStep && !o.tip && !o.message && !o.crossing && !report
            ? complete
              ? '좋아! 이제 다리 확인을 눌러 줘.'
              : o.selected === 4
                ? '반짝이는 아래 칸을 눌러 줘!'
                : o.destination === 4
                  ? '아래 숫자 4를 눌러 줘!'
                  : fresh && o.selected === null && o.destination === null
                    ? openings[0]
                    : ''
            : ''
  const focusRow =
    !o.teacher && !o.crossing && !report && !o.tip && !o.message && o.byLine ? nextLine(m, board) : undefined
  const previous = p.undo.at(-1)
  const protectedAxis =
    !o.teacher &&
    !o.crossing &&
    !report &&
    !o.tip &&
    !o.message &&
    (p.held ||
      (o.byLine &&
        (axes.find((a) => previous && completed(m, previous, a)) ||
          axes.find((a) => completed(m, board, a)))))
  const lost =
    protectedAxis &&
    previous &&
    completed(m, previous, protectedAxis) &&
    !completed(m, board, protectedAxis) &&
    o.selected === null &&
    o.destination === null
  const lineTip =
    focusRow === 'horizontal'
      ? '빛나는 가로줄부터 맞춰 봐!'
      : focusRow
        ? '가로 완성! 이제 세로를 이어요.'
        : ''
  const explainBy = focusRow && (focusRow === 'horizontal') !== retry ? 1 : 2
  const secretTip =
    o.secret && focusRow && o.selected === null && o.destination === null
      ? `${axisLabel(focusRow)} · ${explainBy}번이 설명하고 ${3 - explainBy}번이 놓아요!`
      : ''
  const coaching = lost
    ? axisLabel(protectedAxis) + '가 바뀌었어. 줄 복구를 누르면 돌아와!'
    : secretTip || baseTip || (!complete && o.selected === null && o.destination === null ? lineTip : '')
  const speech =
    coaching ||
    (!o.teacher &&
    !o.tip &&
    !o.message &&
    !o.crossing &&
    !o.selected &&
    (!o.aid || fresh) &&
    p.phase !== 'practice'
      ? o.destination !== null
        ? '넣을 숫자를 골라 줘!'
        : report
          ? retryTip(m, p)
          : guided
            ? openings[p.intro! - 1]
            : fresh && o.difficulty !== 2
              ? !m.start && !o.aid && !retry
                ? profile(m).all.length === 1
                  ? '정답 찾기 · 두 줄을 맞춰 봐!'
                  : '여러 방법이 있어! 하나만 찾아도 성공이야.'
                : brief(m, o.simpleWords)
              : centerSet && o.difficulty !== 2
                ? '가운데는 두 길이 함께 써!'
                : ''
      : '')
  const newLine =
    o.byLine &&
    o.placed &&
    previous &&
    !completed(m, previous, 'horizontal') &&
    completed(m, board, 'horizontal')
  const reaction = o.tip
    ? 'helping'
    : o.selected !== null
      ? 'choosing'
      : report
        ? report.some((r) => r.right)
          ? 'wave-paw'
          : 'ponder'
        : newLine
          ? 'wave-paw'
          : o.placed
            ? 'placed'
            : ''
  const partial = report?.filter((r) => r.right).length === 1
  const horizontal = board.slice(0, 3).every((v) => v !== null)
  const vertical = [board[3], board[1], board[4]].every((v) => v !== null)
  const built = [
    ...board.map((v, i) => (v === null ? '' : 'plank-' + i)),
    board.some((v) => v !== null) ? 'roped' : '',
    board[1] !== null ? 'middle-built' : '',
    horizontal ? 'across-built' : '',
    vertical ? 'down-built' : '',
    complete ? 'built' : '',
    complete && !report && !changeCenter && !o.crossing && o.placed ? 'ready-check' : '',
    focusRow ? 'guide-' + focusRow : '',
    lost ? 'can-restore' : '',
    o.selected !== null ? 'has-pick' : '',
    o.streak >= 2 && o.crossing ? 'double-cheer' : '',
    focusAxis ? 'review-' + focusAxis : '',
    partial || newLine ? 'halfway' : '',
    !o.teacher && !o.crossing && !report && p.undo.length
      ? complete
        ? 'poised'
        : board.filter((v) => v !== null).length >= 3
          ? 'testing-plank'
          : 'approaching'
      : '',
    !o.teacher && o.placed ? 'step-in' : '',
    o.pair ? 'paired' : '',
    o.placed &&
    p.undo.length &&
    p.undo.at(-1)!.every((v) => v === null || board.includes(v)) &&
    p.undo.at(-1)!.filter((v) => v !== null).length === board.filter((v) => v !== null).length
      ? 'traded'
      : '',
    p.checks >= 2 && report ? 'encourage' : '',
  ].join(' ')
  const face = friend.replace(
    '</div>',
    puppet(world, o.gift) +
      `<b class="mood">${o.tip ? icon('bulb') : reaction === 'ponder' ? '?' : reaction === 'wave-paw' ? '✓' : ''}</b><svg class="win-flag" viewBox="0 0 24 24">${icon('flag')}</svg></div>`,
  )
  const mascot =
    o.teacher || o.crossing || o.tip
      ? face
      : face
          .replace(
            '<div class="otter" aria-hidden="true">',
            '<button type="button" class="otter" data-act="pet" aria-label="수달과 놀기">',
          )
          .replace(/<\/div>$/, '</button>')
  const tiles = board
    .map((value, i) => {
      const locked = i === 1 && m.lockedCenter !== null
      const pressed = value === null ? o.destination === i : o.selected === value
      const available = !locked && !pressed && o.selected !== null
      // Keep only the target highlighted during the first guided placement.
      const hintTarget = available && !(firstStep && !complete && o.selected === 4 && value !== null)
      const action = available ? (value === null ? '놓기' : onBoard ? '서로 바꾸기' : '바꿔 놓기') : ''
      const desc =
        positions[i] +
        (i === 1 && o.pair && !locked ? ', 함께' : '') +
        (i === 1 && value !== null ? ' ' : ' 칸, ') +
        (value ?? '비어 있음') +
        (locked ? ', 고정' : '') +
        (pressed ? ', 선택됨' : '') +
        (action ? ', ' + action : '')
      const highlight = o.tip ? tipAxis : ''
      const belongs = (a: Axis) => i === 1 || (a === 'horizontal' ? i < 3 : i >= 3)
      const state = report?.filter((r) => belongs(r.axis))
      const mark = state?.length
        ? state.every((r) => r.right)
          ? 'row-ok'
          : 'row-wrong'
        : highlight && belongs(highlight)
          ? 'traced'
          : ''
      const deltas = report
        ? axes
            .map((a) => {
              if (!'DR'.includes(m[a][0])) return ''
              const idx = a === 'horizontal' ? [0, 1] : [3, 1]
              const j = idx.indexOf(i)
              if (j < 0) return ''
              const nums = line(board as Solution, a)
              const diff = nums[j + 1] - nums[j]
              return `<b class="edge-delta ${a[0]}" style="grid-area:${i === 3 ? 1 : 2}/${i === 0 ? 1 : 2}/${i === 3 ? 2 : 3}/${i === 0 ? 2 : 3}">${diff >= 0 ? '+' : ''}${diff}</b>`
            })
            .join('')
        : ''
      const focus = demo?.focus
      const keep = protectedAxis && completed(m, board, protectedAxis) && belongs(protectedAxis)
      const cls = `cell ${keep ? 'kept-line' : ''} ${focusRow && belongs(focusRow) ? 'focus-row' : ''} ${last === i ? 'last-space' : ''} ${o.quickSlot === i ? 'quick-filled' : ''} ${hintTarget ? (value === null ? 'can-place' : 'can-swap') : ''} ${focusAxis && belongs(focusAxis) ? 'inspect-line' : ''} ${o.destination === i ? 'aimed' : ''} ${guided && value === null ? 'lesson' : ''} ${focus ? (belongs(focus) ? 'focus-line' : 'fade-line') : ''} ${mark} ${i === 1 && p.phase === 'retry' && value === p.first?.[1] ? 'change-center' : ''} pos${i} ${colors[i]} ${value === null ? 'vacant' : ''} ${pressed ? 'selected' : ''} ${(value ?? 0) > 9 ? 'double' : ''}`
      return (
        btn(
          'slot-' + i,
          `${i === 1 ? `<small>${locked ? icon('lock') : o.pair ? '함께' : '가운데'}</small> ` : ''}<span>${value ?? '?'}</span>${hintTarget && value !== null ? '<i class="swap-mark" aria-hidden="true">⇄</i>' : ''}`,
          cls,
          desc,
          `aria-pressed="${pressed}" ${value !== null ? `data-value="${value}"` : ''} ${locked ? 'data-locked="true"' : ''}`,
        ) + deltas
      )
    })
    .join('')
  const inTray = tray
    .map((v) =>
      board.includes(v)
        ? `<i class="socket ${v > 9 ? 'double' : ''}" data-used="${v}" aria-hidden="true"><span>${v}</span></i>`
        : btn(
            'tile-' + v,
            String(v),
            `tile ${firstStep && !complete && v === 4 && !o.selected ? 'first-pick' : ''} ${v === o.selected ? 'selected' : ''} ${v > 9 ? 'double' : ''}`,
            `타일 ${v}${v === o.selected ? ', 선택됨' : ''}`,
            `aria-pressed="${v === o.selected}" data-value="${v}"`,
          ),
    )
    .join('')
  const teacherTools = demo ? teacherBar(demo, o.large, m.lockedCenter !== null, o.crossing) : ''
  return `${o.teacher ? teacherTools : ''}<section class="field shade-${o.shade} ${o.teacher ? 'demo' : ''} ${o.teacher && o.large ? 'large' : ''}"><div ${demo?.writing || showing ? 'inert' : ''} class="scene ${built} ${final ? 'finale' : ''} ${o.bridges >= 9 ? 'flourishing' : ''} ${o.reunion ? 'meet' : ''} ${o.zoneWin ? 'zone-win' : ''} ${reaction} ${p.phase === 'practiceResult' ? 'quick' : ''} ${p.phase === 'compare' ? 'flag-win' : ''} ${o.crossing ? 'crossing' : ''} ${o.arrived ? 'arrived' : ''}">
  ${backdrop(world)}${o.teacher ? '' : season(world)}${o.crossing && !o.teacher ? season(world, true, o.reunion || final) : ''}${growth(world, o.bridges, final, o.bridges === size, o.buddy, o.reunion, o.teacher, !o.crossing && !o.teacher && !o.tip && !report && !o.message && !o.aid && !retry && o.selected === null)}${bridge}${flag}${mascot}
  ${speech ? `<p class="chat">${speech}</p>` : ''}
  ${o.crossing ? `<div class="cross-trail" aria-hidden="true"><i></i><i></i><i></i></div><div class="celebrate" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--angle:${i * 22.5}deg"></i>`).join('')}</div>` : ''}
  <header>${o.teacher ? btn('exit', logo, 'brand', '시연 종료하고 시작으로') : btn('map', icon('left') + '<span>지도</span>', 'teal move-back', '지도 · 미션 지도로 돌아가기')}
  <h1 class="sign ${m.title.length >= 6 ? 'wide' : ''}"><i></i>${m.id} ${m.title}<i></i></h1>
  <div class="top-actions">${btn(o.teacher ? 'settings' : 'menu', icon('gear'), 'orb', o.teacher ? '설정' : '판 다시 놓기 및 설정', o.crossing && !o.teacher ? 'disabled' : '')}${soundBtn(o.sound)}</div></header>
  <div class="rules">${axes.map((axis) => `<div class="rule ${axis} ${report ? (report.find((r) => r.axis === axis)?.right ? 'ok' : 'again') : ''} ${'AMXQ'.includes(m[axis]) || o.simpleWords ? 'long' : 'BF'.includes(m[axis][0]) || m[axis] === 'G' ? 'extended' : ''}">${role(axis)}${o.crossing ? icon('check') : arrow(axis === 'vertical')}${axisLabel(axis)} ${label(m[axis], axis === 'vertical', o.simpleWords)}${!o.crossing && !showing ? btn('read-' + axis, icon('sound'), 'rule-read', axisLabel(axis) + ' 규칙 읽기 · ' + label(m[axis], axis === 'vertical', o.simpleWords)) : ''}</div>`).join('')}</div>
  ${!o.tip && !report && !o.message && !o.crossing ? thinking(m, board, o.aid, coaching || (fresh && (guided || (m.challenge && m.challenge !== 'build')) ? speech : '')) : ''}
  <div class="board" role="group" aria-label="숫자 다리" ${o.crossing ? 'inert' : ''}>${tiles}</div>
  ${retry ? btn('first-look', icon('flag') + `<span><strong>첫 가운데 ${p.first![1]}</strong><small>${changeCenter ? '<span class="extra">다른 가운데로 도전해요 · </span>' : ''}첫 풀이 보기</small></span>`, 'cream goal') : p.phase === 'practice' ? '<p class="retry-tag">다시 연습</p>' : ''}
  <div class="dock" ${o.crossing && o.teacher ? 'inert' : ''}>
    <div class="undo-stack">${
      o.teacher
        ? btn('undo', icon('undo'), 'orb', '한 수 되돌리기', p.undo.length ? '' : 'disabled') +
          btn('help', icon('book'), 'orb', '놀이 방법')
        : btn(
            'undo',
            icon('undo') + (lost ? '<span>줄 복구</span>' : '<span>무르기</span>'),
            'orb move-undo',
            lost ? '무르기 · 맞힌 줄 복구' : '무르기 · 한 수 되돌리기',
            o.crossing ? 'disabled' : '',
          )
    }</div>
    <div class="rack ${o.destination !== null ? 'waiting-number' : ''}" data-count="${tray.length}" role="group" aria-label="받침대" ${o.crossing ? 'inert' : ''}>${inTray || '<p>모두 놓았어요</p>'}</div>
    <div class="act-stack" ${o.crossing ? 'inert' : ''}>
    ${btn('hint', icon('bulb') + (!o.teacher && report && (p.mistakes ?? 0) >= 4 ? '한 칸 도움' : !o.teacher && ((o.tip && o.tipLevel === 2) || (report && (p.mistakes ?? 0) >= 3)) ? '두 수 힌트' : p.hintStep === 2 ? '힌트 다시 보기' : '힌트'), (!complete ? 'honey' : 'teal') + (p.hintStep === 2 ? ' review-hint' : ''))}
    ${btn('check', icon(retry ? 'flag' : 'check') + checkLabel, complete && !changeCenter ? 'honey' : 'teal', checkLabel)}</div>
  </div>
  ${onBoard && !o.crossing ? btn('return', icon('down') + '받침대로', 'cream return') : ''}
  ${!o.tip && !report && !o.message && !o.crossing && !o.aid ? `<p class="phone-brief">${coaching || (o.destination !== null ? '넣을 숫자를 골라요.' : o.selected !== null ? (onBoard ? '다른 수와 바꾸거나 빈칸으로 옮겨요.' : '놓을 칸을 눌러요. ⇄는 바꿔 놓기예요.') : changeCenter ? '가운데 수를 바꾸고 두 길을 다시 이어요.' : complete ? speech || '두 규칙을 모두 맞췄나요?' : speech || '숫자를 누르거나 끌어서 놓아요.')}</p>` : ''}
  ${o.message ? `<div class="toast">${o.message}</div>` : ''}
  ${report ? feedback(m, p, o.clueIndex) : ''}
  ${o.tip ? `<aside class="guide hint-bubble"><div class="bubble-inner"><header>${icon('bulb')} ${o.tipLevel}단계 힌트</header>${btn('close', icon('close'), 'plain close-guide', '힌트 닫기')}<p>${o.tip}</p><div class="guide-actions">${!o.teacher && !o.byLine && o.difficulty === 1 && (p.mistakes ?? 0) > 0 ? btn('line-tip', '한 줄씩', 'cream') : ''}${o.tipLevel === 1 ? btn('hint-next', '2단계 힌트', 'honey') : btn('hint-prev', '1단계 · 다시 보기', 'teal')}</div></div></aside>` : ''}
  ${o.crossing ? btn('skip', '건너뛰기', 'cream skip') : ''}
  </div>${demo && !showing ? `<canvas aria-label="교사 판서" class="ink ${demo.writing ? 'writing' : ''}"></canvas>` : ''}</section>`
}
export function feedback(m: Mission, p: Progress, index: number) {
  const rows = evaluate(m, p.board as Solution)
  const wrong = rows.filter((x) => !x.right)
  const selectedRow = wrong[index] ?? wrong[0]
  const c = p.board[1]!
  const tries = p.mistakes ?? p.checks
  const blocked = wrong.length > 0 && tries >= 2 && m.lockedCenter === null && !solveCenter(m, c)
  const rule = selectedRow && m[selectedRow.axis]
  const values = selectedRow && line(p.board as Solution, selectedRow.axis)
  let note = selectedRow?.clue
  if (blocked) note = `가운데 ${c}로는 두 줄을 맞출 수 없어요. 가운데를 바꿔 볼까요?`
  else if (rule && values && tries >= 2) {
    const [a, b, c] = values
    if (rule.startsWith('S')) note = `목표 ${rule.slice(1)}, 지금은 ${a + b + c}예요. 얼마나 차이 날까요?`
    if (rule.startsWith('D') || rule.startsWith('R'))
      note = `${a} → ${b} → ${c}에서 ${rule.slice(1)}씩 ${rule[0] === 'D' ? '커지' : '작아지'}나요?`
  }
  if (tries >= 2 && selectedRow && rule && !blocked && rule[0] !== 'S') {
    note = expression(m, selectedRow.axis, p.board, true)
  }
  const status = rows
    .map((r) => {
      if (wrong.length === 2 && r !== selectedRow) return btn('clue', axisLabel(r.axis) + ' 단서', 'teal')
      return `<span class="${r.right ? 'correct' : 'wrong'}">${r.right ? '✓' : '↻'} ${r.text}${r.right && wrong.length === 1 ? '!' : ''}</span>`
    })
    .join('')
  return `<aside class="feedback guide ${wrong.length === 2 ? 'two-clues' : ''}"><div class="checks">${status}</div>
  ${wrong.length === 1 && !blocked ? '<strong class="line-cheer">절반 성공! 남은 한 줄만 볼까?</strong>' : ''}
  ${rule && values && !blocked ? `<p class="observation">${observation(rule, values)}</p>` : ''}
  <p>${selectedRow ? (blocked ? '' : axisLabel(selectedRow.axis) + ' · ') + note : `두 규칙은 모두 맞아요. 이번에는 가운데 ${p.first![1]}를 다른 수로 바꿔 보세요.`}</p>
  ${btn('dismiss', icon('close'), 'plain', '단서 닫기')}</aside>`
}
export function hintDirection(m: Mission, p: Progress, level: 1 | 2) {
  if (level === 2 && p.checked && !p.board.includes(null)) {
    const wrong = evaluate(m, p.board as Solution).filter((row) => !row.right)
    if (wrong.length === 1) return wrong[0].axis
  }
  return (m.hintAxes ?? hintAxis[m.id])[level - 1]
}
const hintAxis: Record<string, [Axis, Axis]> = {
  '01': ['vertical', 'vertical'],
  '02': ['vertical', 'horizontal'],
  '03': ['horizontal', 'vertical'],
  '04': ['vertical', 'vertical'],
  '05': ['horizontal', 'horizontal'],
  '06': ['horizontal', 'vertical'],
  '07': ['horizontal', 'vertical'],
  '08': ['horizontal', 'vertical'],
  '09': ['horizontal', 'vertical'],
  '10': ['horizontal', 'vertical'],
  '11': ['horizontal', 'vertical'],
  '12': ['vertical', 'horizontal'],
}
function observation(rule: string, [a, b, c]: number[]) {
  const n = Number(rule.slice(1))
  switch (rule[0]) {
    case 'S':
      return `${a} + ${b} + ${c} = ${a + b + c}`
    case 'G':
    case 'R':
    case 'D':
      return `${a} → ${b} → ${c}`
    case 'F':
      return `${n} ÷ ${[a, b, c].find((v) => n % v)}`
    case 'B':
      return `${[a, b, c].find((v) => v % n)} ÷ ${n}`
    default:
      return `${a} ${operator(rule)} ${b} = ${arithmetic(rule, a, b)} ≠ ${c}`
  }
}
