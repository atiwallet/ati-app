export const VAULT_SHARDS_KEY = 'vault:shards'
export const SHARD_TOTAL = 3

export type ShardFlags = [boolean, boolean, boolean]

function canUseStorage() {
  return typeof localStorage !== 'undefined'
}

export function loadShardFlags(): ShardFlags {
  if (!canUseStorage()) return [false, false, false]
  try {
    const raw = localStorage.getItem(VAULT_SHARDS_KEY)
    if (!raw) return [false, false, false]
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed) || parsed.length !== 3) return [false, false, false]
    return [Boolean(parsed[0]), Boolean(parsed[1]), Boolean(parsed[2])]
  } catch {
    return [false, false, false]
  }
}

export function saveShardFlags(flags: ShardFlags) {
  if (canUseStorage()) localStorage.setItem(VAULT_SHARDS_KEY, JSON.stringify(flags))
  return flags
}

export function markShardBacked(index: 0 | 1 | 2) {
  const flags = loadShardFlags()
  flags[index] = true
  return saveShardFlags(flags)
}

export function shardBackupCount(flags = loadShardFlags()) {
  return flags.filter(Boolean).length
}

export function shardProgressLabel(count: number) {
  return `已备份 ${count}/3 片`
}

export function shardOffsiteHint(count: number) {
  return count < 2 ? '建议再存 1 片到异地' : ''
}

export function shardsComplete(count: number) {
  return count >= 2
}
