export const VAULT_CHANNELS_KEY = 'vault:notify-channels'

export const VAULT_CHANNEL_IDS = ['email', 'device'] as const
export type VaultChannelId = (typeof VAULT_CHANNEL_IDS)[number]

function canUseStorage() {
  return typeof localStorage !== 'undefined'
}

export function loadBoundChannels(): VaultChannelId[] {
  if (!canUseStorage()) return []
  try {
    const raw = localStorage.getItem(VAULT_CHANNELS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is VaultChannelId => id === 'email' || id === 'device')
  } catch {
    return []
  }
}

export function saveBoundChannels(ids: VaultChannelId[]) {
  const unique = VAULT_CHANNEL_IDS.filter(id => ids.includes(id))
  if (canUseStorage()) localStorage.setItem(VAULT_CHANNELS_KEY, JSON.stringify(unique))
  return unique
}

export function bindChannel(id: VaultChannelId) {
  const current = loadBoundChannels()
  if (current.includes(id)) return current
  return saveBoundChannels([...current, id])
}

export function unbindChannel(id: VaultChannelId) {
  return saveBoundChannels(loadBoundChannels().filter(item => item !== id))
}

export function boundChannelCount() {
  return loadBoundChannels().length
}

export function notifiedChannelsText(count: number) {
  return `已通知 ${count} 个渠道`
}
