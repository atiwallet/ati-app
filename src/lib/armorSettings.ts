import { NETWORKS, type NetworkId } from './tokens'

export const ARMOR_FRESH_RECEIVE_KEY = 'armor:fresh-receive'
export const ARMOR_ROUTE_KEY = 'armor:route'
export const ARMOR_HIDE_NUMBERS_KEY = 'armor:hide-numbers'
export const ARMOR_CURTAIN_KEY = 'armor:curtain'
export const ARMOR_TIME_LOCK_KEY = 'armor:time-lock'
export const ARMOR_NO_ANALYTICS_KEY = 'armor:no-analytics'

function canUseStorage() {
  return typeof localStorage !== 'undefined'
}

function readFlag(key: string) {
  return canUseStorage() && localStorage.getItem(key) === '1'
}

function writeFlag(key: string, on: boolean) {
  if (!canUseStorage()) return on
  localStorage.setItem(key, on ? '1' : '0')
  return on
}

export function loadFreshReceive() {
  return readFlag(ARMOR_FRESH_RECEIVE_KEY)
}

export function saveFreshReceive(on: boolean) {
  return writeFlag(ARMOR_FRESH_RECEIVE_KEY, on)
}

export function isNetworkId(value: string | null): value is NetworkId {
  return NETWORKS.some(item => item.id === value)
}

export function loadChosenRoute(): NetworkId | null {
  if (!canUseStorage()) return null
  const raw = localStorage.getItem(ARMOR_ROUTE_KEY)
  return isNetworkId(raw) ? raw : null
}

export function saveChosenRoute(networkId: NetworkId) {
  if (canUseStorage()) localStorage.setItem(ARMOR_ROUTE_KEY, networkId)
  return networkId
}

export function loadHideNumbers() {
  return readFlag(ARMOR_HIDE_NUMBERS_KEY)
}

export function saveHideNumbers(on: boolean) {
  return writeFlag(ARMOR_HIDE_NUMBERS_KEY, on)
}

export function loadCurtain() {
  return readFlag(ARMOR_CURTAIN_KEY)
}

export function saveCurtain(on: boolean) {
  return writeFlag(ARMOR_CURTAIN_KEY, on)
}

export function loadTimeLock() {
  return readFlag(ARMOR_TIME_LOCK_KEY)
}

export function saveTimeLock(on: boolean) {
  return writeFlag(ARMOR_TIME_LOCK_KEY, on)
}

export function loadNoAnalytics() {
  return readFlag(ARMOR_NO_ANALYTICS_KEY)
}

export function saveNoAnalytics(on: boolean) {
  return writeFlag(ARMOR_NO_ANALYTICS_KEY, on)
}
