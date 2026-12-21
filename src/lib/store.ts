import type { Vault } from './vault'

export type Kind = 'main' | 'safe' | 'decoy'
export type Stored = Vault | Record<string, unknown>
export const save = (k: Kind, v: Stored) => localStorage.setItem('vault:' + k, JSON.stringify(v))
export const load = (k: Kind) => {
  const s = localStorage.getItem('vault:' + k)
  return s ? JSON.parse(s) as Stored : null
}
export const drop = (k: Kind) => localStorage.removeItem('vault:' + k)
