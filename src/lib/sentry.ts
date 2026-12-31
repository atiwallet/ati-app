import * as Sentry from '@sentry/react'

const PUBLIC_DSN = 'https://6d3e581cfc46caf8051fcef37716671d@o4512620399296512.ingest.us.sentry.io/4512620402573312'

const SECRET_KEY = /mnemonic|password|passwd|seed|private.?key|secret|vault|salt|^ct$|^iv$|credential/i

export function sentryDsn() {
  const fromEnv = import.meta.env.VITE_SENTRY_DSN
  if (fromEnv) return fromEnv
  if (import.meta.env.PROD) return PUBLIC_DSN
  return ''
}

function looksLikeMnemonic(value: string) {
  const parts = value.trim().toLowerCase().split(/\s+/)
  if (parts.length !== 12 && parts.length !== 24) return false
  return parts.every(word => /^[a-z]+$/.test(word))
}

function looksLikeSecret(value: string) {
  const text = value.trim()
  if (looksLikeMnemonic(text)) return true
  if (/^0x[0-9a-fA-F]{64}$/.test(text) || /^[0-9a-fA-F]{64}$/.test(text)) return true
  if (text.length > 80 && /^[A-Za-z0-9+/=]+$/.test(text)) return true
  return false
}

function redactText(value: string) {
  if (looksLikeSecret(value)) return '[redacted]'
  return value
    .replace(/0x[0-9a-fA-F]{40,}/g, '[redacted-addr]')
    .replace(/\bbc1[a-zA-HJ-NP-Z0-9]{20,}\b/g, '[redacted-addr]')
    .replace(/\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b/g, '[redacted-addr]')
    .replace(/\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g, '[redacted-addr]')
}

function scrub(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[truncated]'
  if (typeof value === 'string') return redactText(value)
  if (typeof value !== 'object' || value == null) return value
  if (Array.isArray(value)) return value.map(item => scrub(item, depth + 1))
  const out: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value)) {
    out[key] = SECRET_KEY.test(key) ? '[redacted]' : scrub(item, depth + 1)
  }
  return out
}

function scrubEvent<T>(event: T): T {
  const copy = scrub(event) as T & {
    request?: { data?: unknown; cookies?: unknown; headers?: unknown }
  }
  if (copy.request) {
    delete copy.request.data
    delete copy.request.cookies
    delete copy.request.headers
  }
  return copy
}

export function analyticsDisabled() {
  try {
    return localStorage.getItem('armor:no-analytics') === '1'
  } catch {
    return false
  }
}

export function setAnalyticsDisabled(disabled: boolean) {
  localStorage.setItem('armor:no-analytics', disabled ? '1' : '0')
  if (disabled) {
    void Sentry.close()
    return
  }
  initSentry()
}

export function initSentry() {
  if (analyticsDisabled()) return
  const dsn = sentryDsn()
  if (!dsn) return
  Sentry.init({
    dsn,
    enabled: true,
    beforeBreadcrumb(breadcrumb) {
      try {
        return scrubBreadcrumb(breadcrumb)
      } catch {
        return null
      }
    },
    beforeSend(event) {
      try {
        return scrubEvent(event)
      } catch {
        return null
      }
    },
  })
  installFetchReporting()
}

function reportUrl(raw: string) {
  try {
    const url = new URL(raw, location.href)
    return `${url.origin}${redactText(url.pathname)}`
  } catch {
    return 'invalid-url'
  }
}

type Crumb = {
  category?: string
  message?: string
  data?: Record<string, unknown>
}

function scrubBreadcrumb(breadcrumb: Crumb) {
  if (breadcrumb.category === 'ui.click' || breadcrumb.category === 'ui.input') return null
  if (typeof breadcrumb.message === 'string') breadcrumb.message = redactText(breadcrumb.message)
  if (breadcrumb.data) {
    const data = { ...breadcrumb.data }
    if (typeof data.url === 'string') data.url = reportUrl(data.url)
    breadcrumb.data = scrub(data) as Record<string, unknown>
  }
  if (breadcrumb.category === 'console' && breadcrumb.data) {
    breadcrumb.data = scrub(breadcrumb.data) as Record<string, unknown>
  }
  return breadcrumb
}

function isSentryHost(raw: string) {
  return raw.includes('sentry.io')
}

async function reportRpc(response: Response, rawUrl: string) {
  const type = response.headers.get('content-type') ?? ''
  if (!type.includes('json')) return
  try {
    const body = await response.clone().json() as { error?: { code?: unknown; message?: unknown }; jsonrpc?: unknown }
    if (!body || body.error == null) return
    if (body.jsonrpc == null && typeof body.error !== 'object') return
    const code = typeof body.error === 'object' && body.error ? body.error.code : ''
    const message = typeof body.error === 'object' && body.error ? String(body.error.message ?? '') : ''
    Sentry.captureMessage('JSON-RPC error', {
      level: 'error',
      extra: {
        url: reportUrl(rawUrl),
        code,
        message: looksLikeSecret(message) ? '[redacted]' : message.slice(0, 180),
      },
    })
  } catch {
    /* ignore non-json bodies */
  }
}

function installFetchReporting() {
  const orig = window.fetch.bind(window)
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url
    if (isSentryHost(raw)) return orig(input, init)
    try {
      const response = await orig(input, init)
      if (response.status >= 500) {
        Sentry.captureMessage(`HTTP ${response.status}`, {
          level: 'error',
          extra: { url: reportUrl(raw), status: response.status },
        })
      } else {
        void reportRpc(response, raw)
      }
      return response
    } catch (error) {
      Sentry.captureException(error)
      throw error
    }
  }
}
