import * as Crypto from 'expo-crypto'

type RandomArray = Parameters<typeof Crypto.getRandomValues>[0]

function fillRandomValues<T extends ArrayBufferView>(array: T): T {
  Crypto.getRandomValues(array as unknown as RandomArray)
  return array
}

const current = globalThis.crypto as Crypto | undefined

if (!current || typeof current.getRandomValues !== 'function') {
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      ...(current ?? {}),
      getRandomValues: fillRandomValues,
    },
  })
}
