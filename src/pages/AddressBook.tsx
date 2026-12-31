import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import {
  addAddressBookEntry,
  deleteAddressBookEntry,
  listAddressBook,
  updateAddressBookEntry,
  type AddressBookEntry,
} from '../lib/addressBook'
import { whitelistLimitReached } from '../lib/subscription'

type Props = {
  onBack: () => void
  onPick?: (entry: AddressBookEntry) => void
  onSubscribe?: () => void
}

export default function AddressBook({ onBack, onPick, onSubscribe }: Props) {
  const { t } = useI18n()
  const [entries, setEntries] = useState(() => listAddressBook())
  const [editing, setEditing] = useState<AddressBookEntry | null>(null)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [err, setErr] = useState('')

  const refresh = () => setEntries(listAddressBook())

  const resetForm = () => {
    setEditing(null)
    setName('')
    setAddress('')
    setErr('')
  }

  const addLocked = !editing && whitelistLimitReached(entries.length)

  const save = () => {
    if (addLocked) {
      onSubscribe?.()
      return
    }
    try {
      if (editing) updateAddressBookEntry(editing.id, name, address)
      else addAddressBookEntry(name, address)
      refresh()
      resetForm()
    } catch {
      setErr(t('addressBookSaveFailed'))
    }
  }

  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('addressBook')}</h1>
      </header>
      <main className="sub-body settings-body">
        <p className="settings-hint">{t('addressBookLead')}</p>
        <label className="field-label">{t('addressName')}</label>
        <input
          className="lock-input"
          value={name}
          onChange={e => { setName(e.target.value); setErr('') }}
          placeholder={t('namePlaceholder')}
        />
        <label className="field-label">{t('address')}</label>
        <input
          className="lock-input"
          value={address}
          onChange={e => { setAddress(e.target.value); setErr('') }}
          placeholder={t('addressPlaceholder')}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        {err ? <div className="lock-err">{err}</div> : null}
        <button
          className="lock-btn"
          type="button"
          data-testid="address-book-save"
          disabled={!addLocked && (!name.trim() || !address.trim())}
          onClick={save}
        >
          {addLocked ? t('subscribeUnlock') : editing ? t('saveAddress') : t('addAddress')}
        </button>
        {editing ? (
          <button className="gate-text-btn" type="button" onClick={resetForm}>{t('cancel')}</button>
        ) : null}

        <div className="address-book-list">
          {entries.length === 0 ? (
            <p className="settings-hint">{t('noAddresses')}</p>
          ) : entries.map(entry => (
            <div className="address-book-item" key={entry.id}>
              <button
                type="button"
                className="address-book-main"
                onClick={() => onPick?.(entry)}
              >
                <span className="address-book-name">{entry.name}</span>
                <span className="address-book-addr">{entry.address}</span>
                <span className="whitelist-badge">{t('whitelisted')}</span>
              </button>
              <div className="address-book-actions">
                <button
                  type="button"
                  className="mnemonic-action"
                  onClick={() => {
                    setEditing(entry)
                    setName(entry.name)
                    setAddress(entry.address)
                    setErr('')
                  }}
                >
                  {t('editAddress')}
                </button>
                <button
                  type="button"
                  className="mnemonic-action"
                  onClick={() => {
                    deleteAddressBookEntry(entry.id)
                    if (editing?.id === entry.id) resetForm()
                    refresh()
                  }}
                >
                  {t('delete')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
