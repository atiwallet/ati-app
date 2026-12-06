import type { Account } from 'viem'

const IDLE_MS = 60_000

let account: Account | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let onLock: (() => void) | null = null

function clearTimer() {
  if (timer) clearTimeout(timer)
  timer = null
}

function resetTimer() {
  clearTimer()
  if (!account) return
  timer = setTimeout(() => lock(), IDLE_MS)
}

function onActivity() {
  resetTimer()
}

function onVisibility() {
  if (document.visibilityState === 'hidden') lock()
}

function startWatch() {
  document.addEventListener('pointerdown', onActivity)
  document.addEventListener('keydown', onActivity)
  document.addEventListener('visibilitychange', onVisibility)
  resetTimer()
}

function stopWatch() {
  document.removeEventListener('pointerdown', onActivity)
  document.removeEventListener('keydown', onActivity)
  document.removeEventListener('visibilitychange', onVisibility)
  clearTimer()
}

export function getAccount() {
  return account
}

export function setAccount(a: Account) {
  account = a
  startWatch()
}

export function lock() {
  account = null
  stopWatch()
  onLock?.()
}

export function armLock(cb: () => void) {
  onLock = cb
}
