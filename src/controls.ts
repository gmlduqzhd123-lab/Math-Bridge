export function btn(action: string, body: string, cls = 'cream', name = '', extra = '') {
  return `<button type="button" data-act="${action}" class="${cls}" ${name ? `aria-label="${name}" title="${name}"` : ''} ${extra}>${body}</button>`
}
