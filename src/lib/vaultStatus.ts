import { hasSafe } from './safe'
import { isVaultFaceDone } from './vaultFace'
import { shardBackupCount, shardOffsiteHint, shardProgressLabel, shardsComplete } from './vaultShards'
import { whitelistComplete } from './vaultWhitelist'

export type VaultStatusId = 'password' | 'face' | 'shards' | 'whitelist'

export type VaultStatusRow = {
  id: VaultStatusId
  complete: boolean
  incompleteLabel: string
  detail: string
  hint: string
}

export function readVaultStatus(): VaultStatusRow[] {
  const shards = shardBackupCount()
  return [
    {
      id: 'password',
      complete: hasSafe(),
      incompleteLabel: '未完成',
      detail: '',
      hint: '',
    },
    {
      id: 'face',
      complete: isVaultFaceDone(),
      incompleteLabel: '未完成',
      detail: '',
      hint: '',
    },
    {
      id: 'shards',
      complete: shardsComplete(shards),
      incompleteLabel: '未完成',
      detail: shardProgressLabel(shards),
      hint: shardOffsiteHint(shards),
    },
    {
      id: 'whitelist',
      complete: whitelistComplete(),
      incompleteLabel: '未完成',
      detail: '',
      hint: '',
    },
  ]
}
