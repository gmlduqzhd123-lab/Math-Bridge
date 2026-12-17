import { btn, modeNames } from './controls.ts'
import type { Mission } from './rules.ts'
import type { Mode } from './progress.ts'
type Plan = { mode: Mode; ids: string[] }
export function parseCourse(raw: string | null, list: Mission[]): Plan | undefined {
  if (!raw || raw.length > 190) return
  const [mode, ...ids] = raw.split('.')
  if (
    (mode !== 'solo' && mode !== 'pair') ||
    !ids.length ||
    new Set(ids).size !== ids.length ||
    !ids.every((id) => list.some((m) => m.id === id))
  )
    return
  return { mode, ids }
}
export function courseUrl(plan: Plan, base: string) {
  const url = new URL(base)
  url.search = ''
  url.searchParams.set('course', [plan.mode, ...plan.ids].join('.'))
  url.hash = 'home'
  return url.href
}
type Show = (title: string, html: string, cls?: string, target?: string) => void
export class Course {
  plan?: Plan
  draft: Plan = { mode: 'pair', ids: [] }
  constructor(list: Mission[]) {
    this.plan = parseCourse(new URLSearchParams(location.search).get('course'), list)
  }
  index(mode: Mode, id: string) {
    return this.plan?.mode === mode ? this.plan.ids.indexOf(id) : -1
  }
  home() {
    const info = this.plan
    if (!info) return ''
    return (
      '<section class="course-start"><strong>선생님의 탐험 코스 · ' +
      modeNames[info.mode] +
      '</strong><span>' +
      info.ids.join(' → ') +
      '</span><div class="actions">' +
      btn('course-start', '코스 시작', 'honey') +
      btn('course-leave', '코스 닫기', 'cream') +
      '</div></section>'
    )
  }
  heading(mode: Mode, id: string) {
    const i = this.index(mode, id)
    return i < 0 ? '' : '코스 ' + (i + 1) + '/' + this.plan!.ids.length + ' · '
  }
  label(mode: Mode, id: string, fallback: string) {
    const idx = this.index(mode, id)
    return idx < 0 ? fallback : idx + 1 === this.plan!.ids.length ? '코스 마치기' : '다음 문제'
  }
  private share(dialog: HTMLDialogElement, modal: Show) {
    const plan = this.draft,
      href = courseUrl(plan, location.href)
    modal(
      '수업용 QR 코드',
      '<p>' +
        modeNames[plan.mode] +
        ' · ' +
        plan.ids.join(' → ') +
        '</p><canvas class="course-qr" aria-label="탐험 코스 QR 코드" role="img"></canvas><input class="course-link" aria-label="탐험 코스 주소" readonly><div class="actions">' +
        btn('course-edit', '수정') +
        btn('course-copy', '주소 복사', 'honey') +
        '</div><p class="course-status" role="status">QR을 찍어 이 코스를 열어요. 학생 기록은 링크에 들어가지 않아요.</p>',
      'course-editor',
    )
    const input = dialog.querySelector<HTMLInputElement>('.course-link')!
    input.value = href
    const canvas = dialog.querySelector<HTMLCanvasElement>('.course-qr')!
    void import('qrcode')
      .then((q) => q.default.toCanvas(canvas, href, { width: 440, margin: 4 }))
      .then(() => {
        canvas.removeAttribute('style')
        canvas.dataset.ready = 'true'
      })
      .catch(() => {
        canvas.hidden = true
        if (input.isConnected)
          dialog.querySelector('.course-status')!.textContent = 'QR 대신 주소를 복사하세요.'
      })
  }
  handle(
    a: string,
    list: Mission[],
    dialog: HTMLDialogElement,
    modal: Show,
    go: (path: string) => void,
    redraw: () => void,
  ) {
    if (!a.startsWith('course-')) return false
    const plan = this.draft
    if (a === 'course-start' && this.plan) go('play/' + this.plan.mode + '/' + this.plan.ids[0])
    else if (a === 'course-leave') {
      const u = new URL(location.href)
      u.searchParams.delete('course')
      history.replaceState(history.state, '', u)
      this.plan = undefined
      redraw()
    } else if (a === 'course-share' && plan.ids.length) this.share(dialog, modal)
    else if (a === 'course-copy') {
      const input = dialog.querySelector<HTMLInputElement>('.course-link')!
      const status = dialog.querySelector('.course-status')!
      input.focus()
      input.select()
      void (async () => {
        try {
          await navigator.clipboard.writeText(input.value)
          status.textContent = '주소를 복사했어요.'
        } catch {
          status.textContent = '선택된 주소를 길게 누르거나 복사 키를 사용하세요.'
        }
      })()
    } else {
      if (a === 'course-add') {
        const id = dialog.querySelector<HTMLSelectElement>('#course-list')?.value
        if (id && !plan.ids.includes(id)) plan.ids.push(id)
      } else if (a === 'course-clear') plan.ids = []
      else if (a.startsWith('course-mode-')) plan.mode = a.endsWith('pair') ? 'pair' : 'solo'
      else if (a.startsWith('course-drop-')) plan.ids = plan.ids.filter((id) => id !== a.slice(-2))
      const selection = plan.ids
        .map((id, i) => btn('course-drop-' + id, i + 1 + '. ' + id + ' ×', 'cream', id + '번 빼기'))
        .join('')
      modal(
        '탐험 코스 만들기',
        '<p>수업 순서대로 미션을 추가하세요. 번호를 누르면 뺄 수 있어요.</p><div class="actions">' +
          (['solo', 'pair'] as const)
            .map((m) =>
              btn(
                'course-mode-' + m,
                modeNames[m],
                plan.mode === m ? 'teal' : 'cream',
                '',
                'aria-pressed="' + (plan.mode === m) + '"',
              ),
            )
            .join('') +
          '</div><div class="course-steps">' +
          selection +
          '</div><div class="actions"><select id="course-list" aria-label="코스에 추가할 미션">' +
          list
            .map(
              (m) =>
                '<option value="' +
                m.id +
                '" ' +
                (plan.ids.includes(m.id) ? 'disabled' : '') +
                '>' +
                m.id +
                ' ' +
                m.title +
                '</option>',
            )
            .join('') +
          '</select>' +
          btn('course-add', '추가', 'teal', '', plan.ids.length >= list.length ? 'disabled' : '') +
          '</div><div class="actions">' +
          btn('course-clear', '비우기') +
          btn('course-share', '링크와 QR 만들기', 'honey', '', plan.ids.length ? '' : 'disabled') +
          '</div>',
        'course-editor',
        a === 'course-add' ? a : undefined,
      )
    }
    return true
  }
}
