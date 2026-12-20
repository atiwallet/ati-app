export type AddressBookEntry = {
  id: string
  name: string
  address: string
}

const STORE_KEY = 'ati:address-book'

function normalizeAddress(address: string) {
  return address.trim().toLowerCase()
}

function readAll(): AddressBookEntry[] {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AddressBookEntry[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(item => item && typeof item.id === 'string' && typeof item.address === 'string')
  } catch {
    return []
  }
}

function writeAll(entries: AddressBookEntry[]) {
  localStorage.setItem(STORE_KEY, JSON.stringify(entries))
}

export function listAddressBook(): AddressBookEntry[] {
  return readAll()
}

export function findAddressBookEntry(address: string): AddressBookEntry | null {
  const needle = normalizeAddress(address)
  if (!needle) return null
  return readAll().find(item => normalizeAddress(item.address) === needle) ?? null
}

export function isWhitelistedAddress(address: string) {
  return findAddressBookEntry(address) != null
}

export function addAddressBookEntry(name: string, address: string): AddressBookEntry {
  const trimmedName = name.trim()
  const trimmedAddress = address.trim()
  if (!trimmedName) throw new Error('name required')
  if (!trimmedAddress) throw new Error('address required')
  const entries = readAll()
  if (entries.some(item => normalizeAddress(item.address) === normalizeAddress(trimmedAddress))) {
    throw new Error('duplicate address')
  }
  const entry: AddressBookEntry = {
    id: crypto.randomUUID(),
    name: trimmedName,
    address: trimmedAddress,
  }
  writeAll([...entries, entry])
  return entry
}

export function updateAddressBookEntry(id: string, name: string, address: string): AddressBookEntry {
  const trimmedName = name.trim()
  const trimmedAddress = address.trim()
  if (!trimmedName) throw new Error('name required')
  if (!trimmedAddress) throw new Error('address required')
  const entries = readAll()
  const index = entries.findIndex(item => item.id === id)
  if (index < 0) throw new Error('not found')
  if (entries.some(item => item.id !== id && normalizeAddress(item.address) === normalizeAddress(trimmedAddress))) {
    throw new Error('duplicate address')
  }
  const next = { id, name: trimmedName, address: trimmedAddress }
  entries[index] = next
  writeAll(entries)
  return next
}

export function deleteAddressBookEntry(id: string) {
  writeAll(readAll().filter(item => item.id !== id))
}

export function clearAddressBook() {
  localStorage.removeItem(STORE_KEY)
}
