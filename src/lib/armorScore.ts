import { loadHideNumbers, loadCurtain, loadFreshReceive, loadChosenRoute, loadNoAnalytics, loadTimeLock } from './armorSettings'
import { hasDecoy } from './decoy'
import { getActiveVaultKind } from './session'
import { loadSharedKey } from './sharedKey'
import { load } from './store'
import { loadBoundChannels } from './vaultChannels'
import { isVaultFaceDone } from './vaultFace'
import { loadShardFlags, shardBackupCount, shardsComplete } from './vaultShards'
import { loadWhitelist } from './vaultWhitelist'
import { vaultIsWatch, type Vault } from './vault'

export const ARMOR_SCORE_CAP = 100

export type ArmorItemId =
  | 'fresh-address'
  | 'chosen-route'
  | 'dark-line'
  | 'face'
  | 'hide-numbers'
  | 'curtain'
  | 'whitelist'
  | 'decoy'
  | 'shared-key'
  | 'time-lock'
  | 'shards'
  | 'keys-on-device'
  | 'no-account'
  | 'no-analytics'

export type ArmorGroupId = 'available' | 'enabled'

export type ArmorItem = {
  id: ArmorItemId
  group: ArmorGroupId
  points: number
  labelKey:
    | 'armorFreshAddress'
    | 'armorChosenRoute'
    | 'armorDarkLine'
    | 'armorFace'
    | 'armorHideNumbers'
    | 'armorCurtain'
    | 'armorWhitelist'
    | 'armorDecoy'
    | 'armorSharedKey'
    | 'armorTimeLock'
    | 'armorShards'
    | 'armorKeysOnDevice'
    | 'armorNoAccount'
    | 'armorNoAnalytics'
}

export const ARMOR_ITEMS: readonly ArmorItem[] = [
  { id: 'fresh-address', group: 'available', points: 5, labelKey: 'armorFreshAddress' },
  { id: 'chosen-route', group: 'available', points: 5, labelKey: 'armorChosenRoute' },
  { id: 'dark-line', group: 'available', points: 6, labelKey: 'armorDarkLine' },
  { id: 'face', group: 'enabled', points: 8, labelKey: 'armorFace' },
  { id: 'hide-numbers', group: 'enabled', points: 3, labelKey: 'armorHideNumbers' },
  { id: 'curtain', group: 'enabled', points: 5, labelKey: 'armorCurtain' },
  { id: 'whitelist', group: 'enabled', points: 4, labelKey: 'armorWhitelist' },
  { id: 'decoy', group: 'enabled', points: 8, labelKey: 'armorDecoy' },
  { id: 'shared-key', group: 'enabled', points: 14, labelKey: 'armorSharedKey' },
  { id: 'time-lock', group: 'enabled', points: 10, labelKey: 'armorTimeLock' },
  { id: 'shards', group: 'enabled', points: 10, labelKey: 'armorShards' },
  { id: 'keys-on-device', group: 'enabled', points: 12, labelKey: 'armorKeysOnDevice' },
  { id: 'no-account', group: 'enabled', points: 10, labelKey: 'armorNoAccount' },
  { id: 'no-analytics', group: 'enabled', points: 5, labelKey: 'armorNoAnalytics' },
]

export type ArmorRow = ArmorItem & { done: boolean }

function activeVault(): Vault | null {
  const kind = getActiveVaultKind() === 'decoy' ? 'decoy' : 'main'
  return load(kind) as Vault | null
}

export function armorItemDone(id: ArmorItemId): boolean {
  if (id === 'fresh-address') return loadFreshReceive()
  if (id === 'chosen-route') return loadChosenRoute() != null
  if (id === 'dark-line') return loadBoundChannels().length > 0
  if (id === 'face') return isVaultFaceDone()
  if (id === 'hide-numbers') return loadHideNumbers()
  if (id === 'curtain') return loadCurtain()
  if (id === 'whitelist') return loadWhitelist().length > 0
  if (id === 'decoy') return hasDecoy()
  if (id === 'shared-key') return loadSharedKey() != null
  if (id === 'time-lock') return loadTimeLock()
  if (id === 'shards') return shardsComplete(shardBackupCount(loadShardFlags()))
  if (id === 'keys-on-device') return !vaultIsWatch(activeVault())
  if (id === 'no-account') return true
  return loadNoAnalytics()
}

export function armorRows(): ArmorRow[] {
  return ARMOR_ITEMS.map(item => ({ ...item, done: armorItemDone(item.id) }))
}

export function armorRawScore(rows = armorRows()) {
  return rows.reduce((sum, row) => sum + (row.done ? row.points : 0), 0)
}

export function armorScore(rows = armorRows()) {
  return Math.min(ARMOR_SCORE_CAP, armorRawScore(rows))
}

export function armorGroup(group: ArmorGroupId, rows = armorRows()) {
  return rows.filter(row => row.group === group)
}
