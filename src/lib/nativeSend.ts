import * as ecc from '@bitcoinerlab/secp256k1'
import { HDKey } from '@scure/bip32'
import { mnemonicToSeedSync } from '@scure/bip39'
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from '@solana/web3.js'
import { address, initEccLib, networks, payments, Psbt } from 'bitcoinjs-lib'
import { ECPairFactory } from 'ecpair'
import { derivePath } from 'ed25519-hd-key'
import { bytesToHex } from 'viem'
import { bitcoinDerivationPath, solanaDerivationPath } from './multiChainAddress'
import type { MnemonicSession } from './walletSession'
import { getMnemonicSession } from './walletSession'

initEccLib(ecc)
const ECPair = ECPairFactory(ecc)

const BLOCKSTREAM_MAIN = 'https://blockstream.info/api'
const BLOCKSTREAM_TEST = 'https://blockstream.info/testnet/api'

function blockstreamBase(testnet: boolean) {
  return testnet ? BLOCKSTREAM_TEST : BLOCKSTREAM_MAIN
}

function solanaRpc(testnet: boolean) {
  return testnet ? 'https://api.devnet.solana.com' : 'https://api.mainnet-beta.solana.com'
}

async function solanaKeypair(session: MnemonicSession): Promise<Keypair> {
  const seed = mnemonicToSeedSync(session.mnemonic, session.passphrase)
  const path = solanaDerivationPath(session.accountIndex)
  const { key } = derivePath(path, bytesToHex(seed).replace(/^0x/, ''))
  return Keypair.fromSeed(key)
}

function bitcoinHdNode(session: MnemonicSession, testnet: boolean) {
  const seed = mnemonicToSeedSync(session.mnemonic, session.passphrase)
  const root = HDKey.fromMasterSeed(seed)
  return root.derive(bitcoinDerivationPath(session.accountIndex, testnet))
}

export function parseDecimalToUnits(value: string, decimals: number): bigint | null {
  const trimmed = value.trim()
  if (!trimmed || !/^\d+(\.\d+)?$/.test(trimmed)) return null
  const [whole, frac = ''] = trimmed.split('.')
  if (frac.length > decimals) return null
  const fracPadded = (frac + '0'.repeat(decimals)).slice(0, decimals)
  try {
    return BigInt(whole + fracPadded)
  } catch {
    return null
  }
}

export async function sendNativeSol(recipient: string, amountHuman: string, testnet: boolean): Promise<string> {
  const session = getMnemonicSession()
  if (!session) throw new Error('Wallet is locked')
  const lamports = parseDecimalToUnits(amountHuman, 9)
  if (lamports == null || lamports <= 0n) throw new Error('invalid amount')
  const keypair = await solanaKeypair(session)
  const connection = new Connection(solanaRpc(testnet), 'confirmed')
  const tx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: keypair.publicKey,
      toPubkey: new PublicKey(recipient.trim()),
      lamports: Number(lamports),
    }),
  )
  const sig = await sendAndConfirmTransaction(connection, tx, [keypair], { commitment: 'confirmed' })
  return sig
}

type Utxo = { txid: string; vout: number; value: number }

async function fetchUtxos(ownAddress: string, testnet: boolean): Promise<Utxo[]> {
  const res = await fetch(`${blockstreamBase(testnet)}/address/${ownAddress}/utxo`)
  if (!res.ok) throw new Error('failed to load UTXOs')
  const data = (await res.json()) as Utxo[]
  return data
}

export async function sendNativeBtc(recipient: string, amountHuman: string, testnet: boolean): Promise<string> {
  const session = getMnemonicSession()
  if (!session) throw new Error('Wallet is locked')
  const sats = parseDecimalToUnits(amountHuman, 8)
  if (sats == null || sats <= 0n) throw new Error('invalid amount')
  const network = testnet ? networks.testnet : networks.bitcoin
  const child = bitcoinHdNode(session, testnet)
  if (!child.publicKey || !child.privateKey) throw new Error('no bitcoin key')
  const payment = payments.p2wpkh({ pubkey: child.publicKey, network })
  const fromAddress = payment.address
  if (!fromAddress) throw new Error('no change address')

  const utxos = await fetchUtxos(fromAddress, testnet)
  if (utxos.length === 0) throw new Error('insufficient funds')

  const feeRateRes = await fetch(`${blockstreamBase(testnet)}/fee-estimates`)
  const feeEstimates = feeRateRes.ok ? ((await feeRateRes.json()) as Record<string, number>) : {}
  const feeRate = Math.ceil(feeEstimates['3'] ?? feeEstimates['6'] ?? 8)

  const psbt = new Psbt({ network })
  let totalIn = 0n
  const target = sats
  for (const utxo of utxos) {
    const prevHex = await fetch(`${blockstreamBase(testnet)}/tx/${utxo.txid}/hex`).then(r => r.text())
    psbt.addInput({
      hash: utxo.txid,
      index: utxo.vout,
      witnessUtxo: {
        script: address.toOutputScript(fromAddress, network),
        value: BigInt(utxo.value),
      },
      nonWitnessUtxo: Buffer.from(prevHex, 'hex'),
    })
    totalIn += BigInt(utxo.value)
    if (totalIn >= target + BigInt(feeRate * 110)) break
  }

  if (totalIn < target) throw new Error('insufficient funds')

  const estimatedVsize = 110 + psbt.inputCount * 68
  const fee = BigInt(Math.ceil(estimatedVsize * feeRate))
  if (totalIn < target + fee) throw new Error('insufficient funds for fee')

  psbt.addOutput({ address: recipient.trim(), value: target })
  const change = totalIn - target - fee
  if (change > 546n) {
    psbt.addOutput({ address: fromAddress, value: change })
  }

  const signer = ECPair.fromPrivateKey(child.privateKey)
  psbt.signAllInputs(signer)
  psbt.finalizeAllInputs()
  const raw = psbt.extractTransaction().toHex()

  const broadcast = await fetch(`${blockstreamBase(testnet)}/tx`, {
    method: 'POST',
    body: raw,
  })
  if (!broadcast.ok) {
    const err = await broadcast.text()
    throw new Error(err || 'broadcast failed')
  }
  return broadcast.text()
}

export function explorerNativeTxUrl(kind: 'solana' | 'bitcoin', id: string, testnet: boolean): string {
  if (kind === 'solana') {
    const cluster = testnet ? '?cluster=devnet' : ''
    return `https://explorer.solana.com/tx/${id}${cluster}`
  }
  const prefix = testnet ? 'https://mempool.space/testnet/tx/' : 'https://mempool.space/tx/'
  return `${prefix}${id}`
}