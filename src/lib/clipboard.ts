export const CLIPBOARD_CLEAR_MS = 60_000

type ClipboardWriter = (text: string) => Promise<void>

let clearTimer: ReturnType<typeof setTimeout> | null = null
let writer: ClipboardWriter | null = null

async function defaultWrite(text: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      /* fallback below */
    }
  }
  if (typeof document === 'undefined') return
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  area.remove()
}

export function setClipboardWriter(next: ClipboardWriter | null) {
  writer = next
}

export function cancelClipboardClear() {
  if (clearTimer == null) return
  clearTimeout(clearTimer)
  clearTimer = null
}

function scheduleClipboardClear() {
  cancelClipboardClear()
  clearTimer = setTimeout(() => {
    clearTimer = null
    void (writer ?? defaultWrite)('')
  }, CLIPBOARD_CLEAR_MS)
}

export async function copyText(text: string) {
  await (writer ?? defaultWrite)(text)
}

export async function copyAddress(address: string) {
  await copyText(address)
  scheduleClipboardClear()
}

export function clipboardClearPending() {
  return clearTimer != null
}
