import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CLIPBOARD_CLEAR_MS,
  cancelClipboardClear,
  copyAddress,
  copyText,
  setClipboardWriter,
} from '../src/lib/clipboard'
import {
  addAddressBookEntry,
  clearAddressBook,
  deleteAddressBookEntry,
  findAddressBookEntry,
  isWhitelistedAddress,
  listAddressBook,
  updateAddressBookEntry,
} from '../src/lib/addressBook'
import {
  MAX_UINT256,
  MAX_UINT256_HEX,
  ensureDemoApprovals,
  isUnlimitedApproval,
  listApprovals,
  revokeApproval,
} from '../src/lib/approvals'
import {
  failedAttempts,
  isLockedOut,
  lockoutRemainingMs,
  recordUnlockFailure,
  recordUnlockSuccess,
} from '../src/lib/lockout'
import { isFourDigitPin } from '../src/lib/pin'
import { isSixDigitPin } from '../src/lib/safePin'
import {
  canAutoRevealMnemonic,
  isBackupDone,
  markBackupDone,
  markMnemonicShownOnce,
  markNeedsBackup,
  wasMnemonicShownOnce,
} from '../src/lib/backup'
import {
  SCREENSHOT_NOTICE,
  enableScreenshotProtection,
  hasNativeScreenshotBridge,
} from '../src/lib/screenshot'
import { packs } from '../src/lib/i18n/packs'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() { return this.data.size }
  clear() { this.data.clear() }
  getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null }
  key(index: number) { return [...this.data.keys()][index] ?? null }
  removeItem(key: string) { this.data.delete(key) }
  setItem(key: string, value: string) { this.data.set(key, String(value)) }
}

describe('ATI Wallet security features 1-6', () => {
  let clipboard = ''

  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage())
    clipboard = ''
    setClipboardWriter(async (text) => {
      clipboard = text
    })
    cancelClipboardClear()
  })

  afterEach(() => {
    cancelClipboardClear()
    setClipboardWriter(null)
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('clears a copied address after 60s and resets the timer on recopy', async () => {
    vi.useFakeTimers()
    const address = '0x1111111111111111111111111111111111111111'
    await copyAddress(address)
    expect(clipboard).toBe(address)

    await vi.advanceTimersByTimeAsync(30_000)
    expect(clipboard).toBe(address)

    const next = '0x2222222222222222222222222222222222222222'
    await copyAddress(next)
    expect(clipboard).toBe(next)

    await vi.advanceTimersByTimeAsync(30_000)
    expect(clipboard).toBe(next)

    await vi.advanceTimersByTimeAsync(CLIPBOARD_CLEAR_MS - 30_000)
    expect(clipboard).toBe('')
  })

  it('copies the address unchanged before the 60s clear', async () => {
    vi.useFakeTimers()
    const address = '0xAbCDef0123456789AbCDef0123456789AbCDef01'
    await copyAddress(address)
    expect(clipboard).toBe(address)
    await copyText(address)
    expect(clipboard).toBe(address)
  })

  it('supports address book CRUD and whitelist checks', () => {
    const saved = addAddressBookEntry('Alice', '0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')
    expect(listAddressBook()).toHaveLength(1)
    expect(isWhitelistedAddress('0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')).toBe(true)
    expect(findAddressBookEntry(saved.address)?.name).toBe('Alice')

    updateAddressBookEntry(saved.id, 'Alice Chen', '0xBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB')
    expect(isWhitelistedAddress(saved.address)).toBe(false)
    expect(findAddressBookEntry('0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb')?.name).toBe('Alice Chen')

    expect(isWhitelistedAddress('0xCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC')).toBe(false)
    deleteAddressBookEntry(saved.id)
    expect(listAddressBook()).toHaveLength(0)
    clearAddressBook()
  })

  it('detects MaxUint256 unlimited approvals and revokes them locally', () => {
    expect(isUnlimitedApproval(MAX_UINT256)).toBe(true)
    expect(isUnlimitedApproval(MAX_UINT256.toString(10))).toBe(true)
    expect(isUnlimitedApproval(MAX_UINT256_HEX)).toBe(true)
    expect(isUnlimitedApproval('0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff')).toBe(true)
    expect(isUnlimitedApproval('1000000000')).toBe(false)

    const seeded = ensureDemoApprovals()
    expect(seeded.some(item => isUnlimitedApproval(item.amount))).toBe(true)
    const unlimited = seeded.find(item => isUnlimitedApproval(item.amount))!
    const revoked = revokeApproval(unlimited.id)
    expect(revoked?.id).toBe(unlimited.id)
    expect(listApprovals().some(item => item.id === unlimited.id)).toBe(false)
  })

  it('locks the safe vault after 5 failures for 5 minutes and leaves the main 4-digit policy unchanged', () => {
    const start = 1_700_000_000_000
    for (let i = 0; i < 4; i += 1) recordUnlockFailure('safe', start)
    expect(isLockedOut('safe', start)).toBe(false)
    expect(failedAttempts('safe')).toBe(4)

    recordUnlockFailure('safe', start)
    expect(failedAttempts('safe')).toBe(5)
    expect(isLockedOut('safe', start)).toBe(true)
    expect(lockoutRemainingMs('safe', start)).toBe(5 * 60 * 1000)
    expect(isLockedOut('safe', start + 5 * 60 * 1000 - 1)).toBe(true)
    expect(isLockedOut('safe', start + 5 * 60 * 1000)).toBe(false)

    recordUnlockSuccess('safe')
    expect(failedAttempts('safe')).toBe(0)

    for (let i = 0; i < 5; i += 1) recordUnlockFailure('main', start)
    expect(isLockedOut('main', start)).toBe(false)
    expect(failedAttempts('main')).toBe(5)
    for (let i = 0; i < 5; i += 1) recordUnlockFailure('main', start)
    expect(failedAttempts('main')).toBe(10)
    expect(isLockedOut('main', start)).toBe(true)
    expect(lockoutRemainingMs('main', start)).toBe(5 * 60 * 1000)

    expect(isFourDigitPin('1234')).toBe(true)
    expect(isFourDigitPin('123456')).toBe(false)
    expect(isSixDigitPin('123456')).toBe(true)
    expect(isSixDigitPin('12345678')).toBe(false)
    expect(isSixDigitPin('1234')).toBe(false)
  })

  it('marks the creation mnemonic as shown once so home cannot auto-reveal it again', () => {
    markNeedsBackup('main')
    expect(canAutoRevealMnemonic('main')).toBe(true)
    markMnemonicShownOnce('main')
    expect(wasMnemonicShownOnce('main')).toBe(true)
    expect(canAutoRevealMnemonic('main')).toBe(false)
    markBackupDone('main')
    expect(isBackupDone('main')).toBe(true)
    expect(canAutoRevealMnemonic('main')).toBe(false)
  })

  it('exposes the screenshot notice and native FLAG_SECURE hook', () => {
    expect(SCREENSHOT_NOTICE).toBe('请勿截图')
    expect(packs.zh.notInWhitelist).toBe('未在白名单')
    const calls: boolean[] = []
    vi.stubGlobal('window', {
      ATIWalletNative: {
        setSecureFlag: (enabled: boolean) => {
          calls.push(enabled)
        },
      },
    })
    expect(hasNativeScreenshotBridge()).toBe(true)
    expect(enableScreenshotProtection()).toBe(true)
    expect(calls).toEqual([true])
  })
})
