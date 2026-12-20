import QRCode from 'qrcode'
import { loadNetwork } from './chain'

export function receiveChainId() {
  return loadNetwork() === 'testnet' ? 84532 : 8453
}

export function eip681ReceiveUri(address: string) {
  return `ethereum:${address}@${receiveChainId()}`
}

export function shortReceiveAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

export async function renderReceiveQr(address: string) {
  return QRCode.toDataURL(eip681ReceiveUri(address), {
    errorCorrectionLevel: 'H',
    margin: 4,
    width: 240,
    color: { dark: '#000000', light: '#F2EFE8' },
  })
}
