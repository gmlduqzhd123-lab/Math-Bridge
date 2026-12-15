import { arrow, backdrop, bridge, flag, friend, icon, logo } from './art.ts'
import { available, positions } from './board.ts'
import { axisLabel, label, evaluate } from './content.ts'
import { axes, type Mission, type Solution } from './rules.ts'
import type { Progress } from './progress.ts'
export function btn(action: string, body: string, cls = 'cream', name = '', extra = '') {
  return `<button type="button" data-act="${action}" class="${cls}" ${name ? `aria-label="${name}" title="${name}"` : ''} ${extra}>${body}</button>`
}
export const soundBtn = (on: boolean) =>
  btn('sound', icon(on ? 'sound' : 'mute'), 'orb', on ? '소리 끄기' : '소리 켜기', `aria-pressed="${on}"`)
export interface PlayOptions {
  sound: boolean
  selected: number | null
  teacher: boolean
  large: boolean
  clueIndex: number
  message: string
  crossing: boolean
  arrived: boolean
}
export const colors = ['sky', 'gold', 'sky', 'mint', 'mint']
export function play(m: Mission, p: Progress, o: PlayOptions) {
  const { board } = p
  const tray = available(m, board)
  const complete = !board.includes(null)
  const onBoard = o.selected !== null && board.includes(o.selected)
  const tiles = board
    .map((value, i) => {
      const locked = i === 1 && m.lockedCenter !== null
      const pressed = value !== null && o.selected === value
      const desc =
        positions[i] +
        (i === 1 && value !== null ? ' ' : ' 칸, ') +
        (value ?? '비어 있음') +
        (locked ? ', 고정' : '') +
        (pressed ? ', 선택됨' : '')
      const cls = `cell pos${i} ${colors[i]} ${value === null ? 'vacant' : ''} ${pressed ? 'selected' : ''} ${(value ?? 0) > 9 ? 'double' : ''}`
      return btn(
        'slot-' + i,
        `${i === 1 ? `<small>${locked ? icon('lock') : '가운데'}</small> ` : ''}<span>${value ?? '?'}</span>`,
        cls,
        desc,
        `aria-pressed="${pressed}"`,
      )
    })
    .join('')
  const inTray = tray
    .map((v) =>
      btn(
        'tile-' + v,
        String(v),
        `tile ${v === o.selected ? 'selected' : ''} ${v > 9 ? 'double' : ''}`,
        `타일 ${v}${v === o.selected ? ', 선택됨' : ''}`,
        `aria-pressed="${v === o.selected}"`,
      ),
    )
    .join('')
  const teacherTools = `<nav class="tools" aria-label="교사 시연" ${o.crossing ? 'inert' : ''}>
    <label><span class="sr">미션 선택</span><select aria-label="미션 선택" id="jump"></select></label>
    ${btn('zoom', o.large ? '축소' : '확대')}${btn('example', '예시 풀이')}${btn('note', '해설')}${btn('reset', '처음부터')}${btn('exit', '시연 종료', 'teal')}</nav>`
  return `${o.teacher ? teacherTools : ''}<section class="field ${o.teacher ? 'demo' : ''} ${o.teacher && o.large ? 'large' : ''}"><div class="scene ${o.crossing ? 'crossing' : ''} ${o.arrived ? 'arrived' : ''}">
  ${backdrop}${bridge}${flag}${friend}
  <header>${btn(o.teacher ? 'exit' : 'home', logo, 'brand', o.teacher ? '시연 종료하고 시작으로' : '시작 화면')}
  <h1 class="sign ${m.title.length >= 6 ? 'wide' : ''}"><i></i>${m.id} ${m.title}<i></i></h1>
  <div class="top-actions">${btn(o.teacher ? 'settings' : 'map', icon(o.teacher ? 'gear' : 'map'), 'orb', o.teacher ? '설정' : '모험 지도')}${soundBtn(o.sound)}</div></header>
  <div class="rules">${axes.map((axis) => `<div class="rule ${axis} ${'AM'.includes(m[axis]) ? 'long' : ''}">${o.crossing ? icon('check') : arrow(axis === 'vertical')}${axisLabel(axis)} ${label(m[axis], axis === 'vertical')}</div>`).join('')}</div>
  <div class="board" role="group" aria-label="숫자 다리" ${o.crossing ? 'inert' : ''}>${tiles}</div>
  ${p.phase === 'retry' ? `<p class="retry-tag">첫 가운데 ${p.first![1]}</p>` : p.phase === 'practice' ? '<p class="retry-tag">다시 연습</p>' : ''}
  <div class="dock" ${o.crossing ? 'inert' : ''}>
    <div class="undo-stack">${btn('undo', icon('undo'), 'orb', '한 수 되돌리기', p.undo.length ? '' : 'disabled')}${btn(o.teacher ? 'help' : 'menu', icon(o.teacher ? 'book' : 'gear'), 'orb', o.teacher ? '놀이 방법' : '판 다시 놓기 및 설정')}</div>
    <div class="rack" data-count="${tray.length}" role="group" aria-label="받침대">${inTray || '<p>모두 놓았어요</p>'}</div>
    <div class="act-stack">
    ${btn('hint', icon('bulb') + (p.hintStep === 2 ? '힌트 다시 보기' : '힌트'), (!complete ? 'honey' : 'teal') + (p.hintStep === 2 ? ' review-hint' : ''))}
    ${btn('check', icon('check') + '다리 확인', complete ? 'honey' : 'teal', '다리 확인')}</div>
  </div>
  ${onBoard && !o.crossing ? btn('return', icon('down') + '받침대로', 'cream return') : ''}
  ${o.message ? `<div class="toast">${o.message}</div>` : ''}
  ${p.checked ? feedback(m, p, o.clueIndex) : ''}
  ${o.crossing ? btn('skip', '건너뛰기', 'cream skip') : ''}
  </div></section>`
}
export function feedback(m: Mission, p: Progress, index: number) {
  const rows = evaluate(m, p.board as Solution)
  const wrong = rows.filter((x) => !x.right)
  return `<aside class="feedback"><div>${rows.map((r) => `<span class="${r.right ? 'correct' : 'wrong'}">${r.right ? '✓' : '↻'} ${r.text}</span>`).join('')}</div>
  <p>${wrong.length ? axisLabel(wrong[index].axis) + ' · ' + wrong[index].clue : `두 규칙은 모두 맞아요. 이번에는 가운데 ${p.first![1]}를 다른 수로 바꿔 보세요.`}</p>
  ${wrong.length === 2 ? btn('clue', axisLabel(wrong[1 - index].axis) + ' 단서', 'teal') : ''}${btn('dismiss', icon('close'), 'plain', '단서 닫기')}</aside>`
}
