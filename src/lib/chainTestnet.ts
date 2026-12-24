import { getAddress, keccak256, toBytes } from 'viem'

export function deriveTestnetAddress(main: `0x${string}`): `0x${string}` {
  const hash = keccak256(toBytes(`tr-testnet:${main.toLowerCase()}`))
  return getAddress(`0x${hash.slice(26)}`)
}