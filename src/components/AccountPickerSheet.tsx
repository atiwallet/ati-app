import { useEffect, useRef, useState } from 'react'
import { Sheet } from './Sheet'
import { useI18n } from './I18nProvider'
import {
  MAX_EVM_ACCOUNTS,
  accountDisplayName,
  addEvmAccount,
  canUseEvmAccounts,
  readActiveEvmIndex,
  readEvmSlotIndices,
  renameEvmAccount,
  switchEvmAccount,
} from '../lib/evmAccounts'
import { cloneLimitReached } from '../lib/subscription'

type Props = {
  open: boolean
  onClose: () => void
  onSwitched: (address: string) => void
  onSubscribe: () => void
}

const LONG_PRESS_MS = 500

export default function AccountPickerSheet({ open, onClose, onSwitched, onSubscribe }: Props) {
  const { t } = useI18n()
  const [activeIndex, setActiveIndex] = useState(() => readActiveEvmIndex())
  const [slots, setSlots] = useState(() => readEvmSlotIndices())
  const [renameIndex, setRenameIndex] = useState<number | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const pressTimer = useRef<number | null>(null)
  const longPressIndex = useRef<number | null>(null)

  useEffect(() => {
    if (!open) return
    setActiveIndex(readActiveEvmIndex())
    setSlots(readEvmSlotIndices())
    setRenameIndex(null)
  }, [open])

  if (!canUseEvmAccounts()) return null

  const refreshList = () => {
    setActiveIndex(readActiveEvmIndex())
    setSlots(readEvmSlotIndices())
  }

  const pick = (index: number) => {
    if (renameIndex != null) return
    if (index === readActiveEvmIndex()) {
      onClose()
      return
    }
    const account = switchEvmAccount(index)
    if (!account) return
    setActiveIndex(index)
    onSwitched(account.address)
    onClose()
  }

  const cloneLocked = cloneLimitReached(slots.length)

  const onNew = () => {
    if (cloneLocked) {
      onClose()
      onSubscribe()
      return
    }
    if (slots.length >= MAX_EVM_ACCOUNTS) return
    const created = addEvmAccount()
    if (!created) return
    setActiveIndex(created.index)
    setSlots(readEvmSlotIndices())
    onSwitched(created.account.address)
    onClose()
  }

  const startRename = (index: number) => {
    setRenameIndex(index)
    setRenameValue(accountDisplayName(index))
  }

  const commitRename = () => {
    if (renameIndex == null) return
    renameEvmAccount(renameIndex, renameValue)
    setRenameIndex(null)
    refreshList()
  }

  const clearPressTimer = () => {
    if (pressTimer.current != null) {
      window.clearTimeout(pressTimer.current)
      pressTimer.current = null
    }
    longPressIndex.current = null
  }

  const onItemPointerDown = (index: number) => {
    longPressIndex.current = index
    clearPressTimer()
    pressTimer.current = window.setTimeout(() => {
      startRename(index)
      clearPressTimer()
    }, LONG_PRESS_MS)
  }

  return (
    <Sheet open={open} onClose={onClose} label={t('wallet')}>
      <div className="account-picker">
        <button type="button" className="account-picker-new" onClick={onNew}>
          {cloneLocked ? t('subscribeUnlock') : `+ ${t('newAccount')}`}
        </button>
        <p className="account-picker-hint">{t('accountPickerHint')}</p>
        <ul className="account-picker-list" role="listbox" aria-label={t('wallet')}>
          {slots.map(index => {
            const isActive = index === activeIndex
            const editing = renameIndex === index
            return (
              <li key={index}>
                {editing ? (
                  <form
                    className="account-picker-rename"
                    onSubmit={e => {
                      e.preventDefault()
                      commitRename()
                    }}
                  >
                    <input
                      value={renameValue}
                      onChange={e => setRenameValue(e.target.value)}
                      maxLength={32}
                      autoFocus
                      aria-label={t('renameAccount')}
                    />
                    <button type="submit">{t('done')}</button>
                  </form>
                ) : (
                  <button
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={`account-picker-item${isActive ? ' is-active' : ''}`}
                    onClick={() => pick(index)}
                    onPointerDown={() => onItemPointerDown(index)}
                    onPointerUp={clearPressTimer}
                    onPointerLeave={clearPressTimer}
                    onContextMenu={e => {
                      e.preventDefault()
                      startRename(index)
                    }}
                  >
                    <span className="account-picker-name">{accountDisplayName(index)}</span>
                    {isActive ? <span className="account-picker-check" aria-hidden>✓</span> : null}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        {slots.length >= MAX_EVM_ACCOUNTS ? (
          <p className="account-picker-limit">{t('accountLimit')}</p>
        ) : null}
      </div>
    </Sheet>
  )
}