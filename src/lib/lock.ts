import type { Account } from 'viem'

let account: Account | null = null

export function getAccount() {
  return account
}

export function setAccount(a: Account) {
  account = a
}

export function clearAccount() {
  account = null
}
