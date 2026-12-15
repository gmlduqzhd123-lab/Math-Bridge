import type { Mission, Board, Axis, Solution } from './rules.ts'
import { solveCenter } from './rules.ts'
import { fresh, type Progress } from './progress.ts'
import { initial } from './board.ts'
import { btn } from './controls.ts'

export type Pen = 'pen' | 'highlighter' | 'eraser'
type Stroke = { tool: Pen; points: [number, number][] }
export interface Demo {
  active: 0 | 1
  boards: [Progress, Progress]
  notes: [Stroke[], Stroke[]]
  focus: Axis | null
  reveal: number
  writing: Pen | null
}
export function newDemo(m: Mission): Demo {
  return { active: 0, boards: [fresh(m), fresh(m)], notes: [[], []], focus: null, reveal: 0, writing: null }
}
export function revealBoard(m: Mission, demo: Demo): Board {
  const solution =
    m.id === '04' ? [3, 4, 5, 2, 6] : (m.tiles.map((c) => solveCenter(m, c)).find(Boolean) as Solution)
  const board = initial(m)
  for (const i of [1, 3, 4, 0, 2].filter((i) => board[i] === null).slice(0, demo.reveal))
    board[i] = solution[i]
  return board
}
export function teacherBar(d: Demo, large: boolean, locked: boolean, crossing: boolean) {
  const length = locked ? 4 : 5
  const tag = `<nav class="tools" aria-label="교사 시연" ${crossing ? 'inert' : ''}>`
  if (d.writing)
    return (
      tag +
      `<strong>${d.active ? 'B' : 'A'}판</strong>` +
      (['pen', 'highlighter', 'eraser'] as const)
        .map((name, i) =>
          btn(
            name,
            ['펜', '형광펜', '지우개'][i],
            d.writing === name ? 'honey' : 'cream',
            '',
            `aria-pressed="${d.writing === name}"`,
          ),
        )
        .join('') +
      btn('ink-undo', '한 획 취소') +
      btn('ink-clear', '모두 지우기') +
      btn('pen-end', '판서 마치기', 'teal') +
      '</nav>'
    )
  if (d.reveal)
    return (
      tag +
      `<strong>예시 공개　${d.reveal}/${length}</strong>${btn('reveal-prev', '한 칸 감추기')}${d.reveal < length ? btn('reveal', '한 칸 공개', 'honey') + btn('reveal-all', '전체 공개') : ''}${btn('reveal-end', '내 판으로', 'teal')}</nav>`
    )
  return (
    tag +
    `<label><span class="sr">미션 선택</span><select aria-label="미션 선택" id="jump"></select></label>
 ${btn('zoom', large ? '축소' : '확대')}
 ${btn('teach', d.active ? '수업 도구 · B' : '수업 도구 · A', 'honey')}
 ${btn('pen', '판서')}
 ${btn('example', '예시 풀이')}
 ${btn('note', '해설')}
 ${btn('reset', '처음부터')}
 ${btn('exit', '시연 종료', 'teal')}</nav>`
  )
}
export function teacherPanel(d: Demo, brightness: number) {
  return `<p>지금은 ${d.active ? 'B' : 'A'}판이에요. 두 판에 다른 풀이를 놓아 보세요.</p>
 <div class="actions">
 ${btn('board-a', 'A판', !d.active ? 'teal' : 'cream')}${btn('board-b', 'B판', d.active ? 'teal' : 'cream')}${btn('boards', '두 판 비교', 'honey')}
 </div><p class="tool-label">예시와 발문</p><div class="actions">${btn('reveal', '한 칸 공개')}${btn('reveal-all', '전체 공개')}${btn('prompts', '발문 카드', 'teal')}</div>
 <p class="tool-label">줄 강조와 화면</p>
 <div class="actions">${btn('focus-h', '가로 강조', d.focus === 'horizontal' ? 'teal' : 'cream')}${btn('focus-v', '세로 강조', d.focus === 'vertical' ? 'teal' : 'cream')}${btn('focus-none', '강조 끄기')}
 ${btn('shade', '배경 · ' + ['보통', '어둡게', '밝게'][brightness])}${btn('fullscreen', document.fullscreenElement ? '전체 화면 종료' : '전체 화면', 'teal')}${btn('settings', '학습 도움 설정')}</div>`
}
const responses: Record<string, string> = {
  '01': '가운데 3을 가로에서도 읽고 세로에서도 읽었어요.',
  '02': '가운데 5를 빼면 5가 남아서 양옆에 2와 3을 놓아요.',
  '03': '2에서 2를 빼면 0인데, 0 타일은 없어요.',
  '04': '가운데를 1 줄이면 양옆의 합은 1 커져야 12가 돼요.',
  '05': '맨 오른쪽 수에서 가운데 수를 빼면 왼쪽 수를 알 수 있어요.',
  '06': '위에 2, 아래에 4를 써야 해서 곱셈에 쓸 수가 부족해요.',
  '07': '3 × 4와 4 × 3이에요. 곱은 같지만 가운데가 달라요.',
  '08': '가운데 수를 두 식에 함께 썼어요.',
  '09': '위아래는 짝수보다 1 작거나 큰 홀수예요.',
  '10': '18에서 12를 빼면 6이니까 2와 4예요. 3은 한 장뿐이에요.',
  '11': '6과 12는 2와 3으로 모두 나누어떨어져요.',
  '12': '가장 작은 2를 곱해도 24가 되어 타일에 없어요.',
}
export function prompts(m: Mission) {
  return `<p>${m.question}</p><details><summary>예상 반응 보기</summary><p>${responses[m.id]}</p></details><p class="tool-label">이어 묻기</p><p>어떤 숫자를 먼저 정했나요? 그 수가 다른 줄에도 필요한지 어떻게 확인했나요?</p>`
}

// Keep only normalized coordinates in the teacher's current in-memory session.
export function bindInk(canvas: HTMLCanvasElement, d: Demo) {
  const ctx = canvas.getContext('2d')!
  const notes = d.notes[d.active]
  const repaint = () => {
    const { width, height } = canvas.getBoundingClientRect()
    const scale = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const stroke of notes) paint(stroke)
  }
  const paint = (stroke: Stroke) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over'
    ctx.strokeStyle =
      stroke.tool === 'highlighter' ? 'rgba(255,232,0,.48)' : stroke.tool === 'pen' ? '#b00056' : '#000'
    ctx.lineWidth = stroke.tool === 'pen' ? Math.max(4, w / 250) : stroke.tool === 'highlighter' ? 26 : 40
    ctx.beginPath()
    const [x, y] = stroke.points[0]
    ctx.moveTo(x * w, y * h)
    for (const [x, y] of stroke.points) ctx.lineTo(x * w, y * h)
    if (stroke.points.length === 1) ctx.lineTo(x * w + 0.01, y * h)
    ctx.stroke()
  }
  const observer = new ResizeObserver(repaint)
  observer.observe(canvas)
  let active: number | null = null
  const append = (e: PointerEvent) => {
    if (e.pointerId !== active) return
    const r = canvas.getBoundingClientRect()
    notes.at(-1)!.points.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height])
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        repaint()
      })
  }
  let frame = 0
  canvas.onpointerdown = (e) => {
    if (!d.writing || active !== null || !e.isPrimary || e.button !== 0) return
    active = e.pointerId
    canvas.setPointerCapture(active)
    notes.push({ tool: d.writing, points: [] })
    append(e)
  }
  canvas.onpointermove = append
  canvas.onpointerup = (e) => {
    if (active === e.pointerId) active = null
  }
  canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  }
}
