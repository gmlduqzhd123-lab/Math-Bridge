import { btn } from './controls.ts'
import { readStore, files, limit, backup, report, inspectBackup, changeSession } from './records.ts'
import { type Save, type StudentStore } from './storage.ts'
import type { Mission } from './rules.ts'

type Modal = (title: string, html: string, cls?: string, target?: string) => void
export function recordActions(dialog: HTMLDialogElement, modal: Modal, reset: () => void) {
  let pending: Save | undefined
  dialog.addEventListener('close', () => {
    pending = undefined
  })
  return (a: string, store: StudentStore, list: Mission[]) => {
    if (a === 'guest-mode') {
      modal(
        store.temporary ? '체험 마치기' : '공용 기기 체험',
        '<p>' +
          (store.temporary
            ? '이번 체험 기록을 모두 지우고 원래 화면으로 돌아갈까요?'
            : '이전 모둠의 기록을 열거나 바꾸지 않아요. 새로고침하거나 체험을 마치면 체험 기록은 사라져요.') +
          '</p><div class="actions">' +
          btn('close', '취소') +
          btn('switch-mode', store.temporary ? '체험 마치기' : '체험 시작', 'honey') +
          '</div>',
      )
    } else if (a === 'switch-mode') changeSession(!store.temporary)
    else if (a === 'files') modal('기록 관리', files(store))
    else if (a === 'backup') backup(store)
    else if (a === 'report') report(store)
    else if (a === 'import') {
      const input = dialog.querySelector<HTMLInputElement>('#load-save')
      if (!input) return true
      input.value = ''
      input.onchange = async () => {
        const file = input.files?.[0]
        if (!file) return
        try {
          if (file.size > limit) throw Error()
          const data = inspectBackup(await file.text(), list)
          if (!input.isConnected) return
          pending = data
          modal(
            '백업 불러오기',
            '<p>혼자 하기 ' +
              Object.keys(data.recordsByMode.solo).length +
              '판 · 짝과 도전 ' +
              Object.keys(data.recordsByMode.pair).length +
              '판</p><p>현재 기록과 설정을 백업 파일의 내용으로 바꿉니다. 되돌리려면 먼저 현재 기록을 백업하세요.</p><div class="actions">' +
              btn('backup', '현재 기록 백업') +
              btn('close', '취소') +
              btn('restore-confirm', '바꾸기', 'honey') +
              '</div>',
          )
        } catch {
          if (input.isConnected)
            dialog.querySelector('.file-note')!.textContent =
              '파일을 열지 못했어요. 전체 백업 JSON 파일을 골라 주세요. 기존 기록은 그대로예요.'
        }
      }
      input.click()
    } else if (a === 'restore-confirm' && pending) {
      const tmp = pending
      pending = undefined
      if (store.restore(tmp)) reset()
      else modal('저장하지 못했어요', '<p>기존 기록을 유지했어요. 저장 공간과 다른 탭을 확인하세요.</p>')
    } else return false
    return true
  }
}
export { readStore }
