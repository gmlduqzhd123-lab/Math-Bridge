import { btn } from './controls.ts'
export function offlinePanel() {
  return (
    '<section class="offline-box"><h3>인터넷 없이 수업하기</h3><p role="status" id="offline-status">준비 상태 확인 중…</p>' +
    btn('offline', '모든 세계와 소리 저장', 'teal') +
    '</section>'
  )
}
export async function checkOffline(prepare = false) {
  const status = document.querySelector<HTMLElement>('#offline-status')
  const button = document.querySelector<HTMLButtonElement>('button[data-act=offline]')
  if (!status || !button) return
  button.disabled = true
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
    status.textContent = '공개 주소에서 최신 브라우저로 열어 주세요.'
    button.hidden = true
    return
  }
  const channel = new MessageChannel()
  let finished = false,
    timer = 0
  const end = (kind: string) => {
    if (finished) return
    finished = true
    channel.port1.close()
    clearTimeout(timer)
    status.textContent =
      kind === 'ready'
        ? '준비 완료 · 모든 세계와 소리를 저장했어요.'
        : kind === 'basic'
          ? '첫 다리는 준비됐어요. 다른 세계와 소리는 인터넷에서 미리 저장하세요.'
          : '준비 상태를 확인하지 못했어요. 연결과 남은 공간을 확인하세요.'
    button.disabled = kind === 'ready'
    button.hidden = kind === 'ready'
  }
  const reset = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => end('error'), 30000)
  }
  reset()
  if (prepare) status.textContent = '수업 자료를 저장하고 있어요.'
  channel.port1.onmessage = ({ data }) => {
    if (data.status) end(data.status)
    else {
      reset()
      status.textContent = '저장 중 · 남은 파일 ' + data.pending + '개'
    }
  }
  try {
    const worker = (await navigator.serviceWorker.ready).active
    if (!finished) worker?.postMessage(prepare ? 'prepare' : 'check', [channel.port2])
  } catch {
    end('error')
  }
}
export function trapOverlay(event: KeyboardEvent) {
  if (event.key !== 'Tab') return
  const panel = document.querySelector('.yq-card,.ysi-card')
  if (!panel) return
  const items = panel.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]')
  const first = items[0],
    last = items[items.length - 1]
  if (!panel.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault()
    ;(event.shiftKey ? last : first)?.focus()
  }
}
