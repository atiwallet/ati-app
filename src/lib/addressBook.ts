const BOOK_KEY = 'ati:address-book'

export type AddressBookStorage = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function storageOf(storage?: AddressBookStorage): AddressBookStorage {
  return storage ?? localStorage
}

export function normalizeAddress(value: string): string | null {
  const trimmed = value.trim()
  if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) return null
  return trimmed.toLowerCase()
}

export function loadAddressBook(storage?: AddressBookStorage): string[] {
  try {
    const raw = storageOf(storage).getItem(BOOK_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const unique = new Set<string>()
    for (const item of parsed) {
      if (typeof item !== 'string') continue
      const normalized = normalizeAddress(item)
      if (normalized) unique.add(normalized)
    }
    return [...unique]
  } catch {
    return []
  }
}

export function saveAddressBook(addresses: string[], storage?: AddressBookStorage) {
  const unique = new Set<string>()
  for (const item of addresses) {
    const normalized = normalizeAddress(item)
    if (normalized) unique.add(normalized)
  }
  storageOf(storage).setItem(BOOK_KEY, JSON.stringify([...unique]))
}

export function addAddressBookEntry(address: string, storage?: AddressBookStorage): string[] {
  const next = loadAddressBook(storage)
  const normalized = normalizeAddress(address)
  if (normalized && !next.includes(normalized)) next.push(normalized)
  saveAddressBook(next, storage)
  return next
}

export function whitelistAddresses(extra: string[] = [], storage?: AddressBookStorage): string[] {
  const unique = new Set(loadAddressBook(storage))
  for (const item of extra) {
    const normalized = normalizeAddress(item)
    if (normalized) unique.add(normalized)
  }
  return [...unique]
}
