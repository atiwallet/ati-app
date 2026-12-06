import type { Account } from 'viem'

const IDLE_MS = 60_000

let account: Account | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let onLock: (() => void) | null = null
let locking = false

function clearTimer() {
  if (timer !== null) {
    clearTimeout(timer)
    timer = null
  }
}

function startTimer() {
  clearTimer()
  timer = setTimeout(() => lock(), IDLE_MS)
}

function onActivity() {
  if (!account) return
  startTimer()
}

function onVisibility() {
  if (document.hidden === true) lock()
}

function onPageShow(e: PageTransitionEvent) {
  if (e.persisted === true) lock()
}

export function getAccount() {
  return account
}

export function setAccount(a: Account) {
  account = a
  clearTimer()
  startTimer()
}

export function clearAccount() {
  account = null
  clearTimer()
}

export function lock() {
  if (locking) return
  if (!account) return
  locking = true
  try {
    clearAccount()
    onLock?.()
  } finally {
    locking = false
  }
}

export function armLock(cb: () => void) {
  onLock = cb
}

if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pageshow', onPageShow)
  document.addEventListener('pointerdown', onActivity)
  document.addEventListener('keydown', onActivity)
}
