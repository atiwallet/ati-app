import { Capacitor } from '@capacitor/core'
import {
  loadShamirPurchased,
  savePro,
  saveShamirPurchased,
} from './ui'

export const PRO_MONTHLY = 'pro_monthly'
export const PRO_YEARLY = 'pro_yearly'
export const SHAMIR_ONCE = 'shamir_once'
export const PRO_ENTITLEMENT = 'pro'

export const STORE_PRODUCTS = [PRO_MONTHLY, PRO_YEARLY, SHAMIR_ONCE] as const
export type StoreProductId = (typeof STORE_PRODUCTS)[number]

export type PurchaseCustomerInfo = {
  entitlements?: {
    active?: Record<string, { productIdentifier?: string } | undefined>
  }
  activeSubscriptions?: readonly string[]
  nonSubscriptionTransactions?: readonly { productIdentifier?: string }[]
  allPurchasedProductIdentifiers?: readonly string[]
}

export type PurchaseResult =
  | { ok: true }
  | { ok: false; reason: 'unavailable' | 'cancelled' | 'failed' | 'unverified' }

let started = false

function matchesProduct(identifier: string | undefined, product: string) {
  if (!identifier) return false
  return identifier === product || identifier.startsWith(`${product}:`)
}

export function subscriptionActive(info: PurchaseCustomerInfo): boolean {
  if (info.entitlements?.active?.[PRO_ENTITLEMENT]) return true
  const active = info.activeSubscriptions ?? []
  return active.some(id => matchesProduct(id, PRO_MONTHLY) || matchesProduct(id, PRO_YEARLY))
}

export function shamirPurchaseVerified(info: PurchaseCustomerInfo): boolean {
  if (info.nonSubscriptionTransactions?.some(item => matchesProduct(item.productIdentifier, SHAMIR_ONCE))) {
    return true
  }
  return info.allPurchasedProductIdentifiers?.some(id => matchesProduct(id, SHAMIR_ONCE)) === true
}

/** Write local flags only from a RevenueCat customer-info payload. */
export function applyCustomerInfo(info: PurchaseCustomerInfo) {
  savePro(subscriptionActive(info))
  if (shamirPurchaseVerified(info)) saveShamirPurchased(true)
  return {
    pro: subscriptionActive(info),
    shamir: loadShamirPurchased(),
  }
}

function revenueCatKey() {
  const platform = Capacitor.getPlatform()
  if (platform === 'ios') return import.meta.env.VITE_REVENUECAT_IOS_API_KEY ?? ''
  if (platform === 'android') return import.meta.env.VITE_REVENUECAT_ANDROID_API_KEY ?? ''
  return ''
}

export function storePurchasesAvailable() {
  return Capacitor.isNativePlatform() && Boolean(revenueCatKey())
}

async function purchasesPlugin() {
  return import('@revenuecat/purchases-capacitor')
}

export async function initPurchases() {
  if (started || !storePurchasesAvailable()) return
  started = true
  try {
    const { Purchases, STOREKIT_VERSION } = await purchasesPlugin()
    await Purchases.configure({
      apiKey: revenueCatKey(),
      storeKitVersion: STOREKIT_VERSION.STOREKIT_2,
    })
    await Purchases.addCustomerInfoUpdateListener(info => {
      applyCustomerInfo(info)
    })
    const { customerInfo } = await Purchases.getCustomerInfo()
    applyCustomerInfo(customerInfo)
  } catch {
    started = false
  }
}

function cancelled(error: unknown) {
  if (!error || typeof error !== 'object') return false
  const record = error as { userCancelled?: boolean; code?: string }
  return record.userCancelled === true || record.code === 'PURCHASE_CANCELLED' || record.code === '1'
}

async function refreshCustomerInfo(fallback: PurchaseCustomerInfo) {
  try {
    const { Purchases } = await purchasesPlugin()
    const { customerInfo } = await Purchases.getCustomerInfo()
    return customerInfo
  } catch {
    return fallback
  }
}

export async function purchaseProduct(productId: StoreProductId): Promise<PurchaseResult> {
  if (!storePurchasesAvailable()) return { ok: false, reason: 'unavailable' }
  try {
    await initPurchases()
    if (!started) return { ok: false, reason: 'failed' }
    const { Purchases, PRODUCT_CATEGORY } = await purchasesPlugin()
    const category = productId === SHAMIR_ONCE
      ? PRODUCT_CATEGORY.NON_SUBSCRIPTION
      : PRODUCT_CATEGORY.SUBSCRIPTION
    const { products } = await Purchases.getProducts({
      productIdentifiers: [productId],
      type: category,
    })
    const product = products.find(item => item.identifier === productId)
    if (!product) return { ok: false, reason: 'failed' }
    const purchased = await Purchases.purchaseStoreProduct({ product })
    const customerInfo = await refreshCustomerInfo(purchased.customerInfo)
    const confirmed = productId === SHAMIR_ONCE
      ? shamirPurchaseVerified(customerInfo) || shamirPurchaseVerified(purchased.customerInfo)
      : subscriptionActive(customerInfo) || subscriptionActive(purchased.customerInfo)
    const verifiedInfo = productId === SHAMIR_ONCE
      ? (shamirPurchaseVerified(customerInfo) ? customerInfo : purchased.customerInfo)
      : (subscriptionActive(customerInfo) ? customerInfo : purchased.customerInfo)
    applyCustomerInfo(verifiedInfo)
    if (!confirmed) return { ok: false, reason: 'unverified' }
    return { ok: true }
  } catch (error) {
    if (cancelled(error)) return { ok: false, reason: 'cancelled' }
    return { ok: false, reason: 'failed' }
  }
}

export async function restorePurchases(): Promise<PurchaseResult> {
  if (!storePurchasesAvailable()) return { ok: false, reason: 'unavailable' }
  try {
    await initPurchases()
    if (!started) return { ok: false, reason: 'failed' }
    const { Purchases } = await purchasesPlugin()
    const { customerInfo } = await Purchases.restorePurchases()
    applyCustomerInfo(customerInfo)
    return { ok: true }
  } catch {
    return { ok: false, reason: 'failed' }
  }
}
