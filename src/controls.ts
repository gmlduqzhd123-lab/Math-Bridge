export const modeNames = { solo: '혼자 하기', pair: '짝과 도전' } as const

export function btn(action: string, body: string, cls = 'cream', name = '', extra = '') {
  return `<button type="button" data-act="${action}" class="${cls}" ${name ? `aria-label="${name}" title="${name}"` : ''} ${extra}>${body}</button>`
}
