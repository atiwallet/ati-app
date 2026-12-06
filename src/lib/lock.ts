import type { Account } from 'viem'

const IDLE_MS = 60_000

let account: Account | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let onLock: (() => void) | null = null
let armed = false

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

function forceLock() {
  if (!account && !armed) return
  lock()
}

function onVisibility() {
  if (document.visibilityState === 'hidden') forceLock()
}

function onPageHide() {
  forceLock()
}

function onPageShow(e: PageTransitionEvent) {
  if (e.persisted) forceLock()
}

function bindGlobal() {
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('pageshow', onPageShow)
  document.addEventListener('pointerdown', onActivity)
  document.addEventListener('keydown', onActivity)
}

export function getAccount() {
  return account
}

export function setAccount(a: Account) {
  account = a
  armed = true
  resetTimer()
}

export function clearAccount() {
  account = null
  clearTimer()
}

export function lock() {
  const was = account !== null || armed
  clearAccount()
  armed = false
  if (was) onLock?.()
}

export function armLock(cb: () => void) {
  onLock = cb
}

if (typeof window !== 'undefined') bindGlobal()
