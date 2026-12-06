import type { Vault } from './vault'

export type Kind = 'main' | 'safe'
export const save = (k: Kind, v: Vault) => localStorage.setItem('vault:' + k, JSON.stringify(v))
export const load = (k: Kind) => { const s = localStorage.getItem('vault:' + k); return s ? JSON.parse(s) as Vault : null }
export const drop = (k: Kind) => localStorage.removeItem('vault:' + k)
