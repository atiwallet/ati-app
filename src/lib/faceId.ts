export type FaceIdResult = 'ok' | 'unavailable' | 'failed'

function hostCanUseWebAuthn(): boolean {
  const host = location.hostname
  if (!host || host.includes(':')) return false
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return false
  return true
}

export async function requestFaceId(): Promise<FaceIdResult> {
  if (typeof PublicKeyCredential === 'undefined') return 'unavailable'
  if (!hostCanUseWebAuthn()) return 'unavailable'
  try {
    const platform = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
    if (!platform) return 'unavailable'
  } catch {
    return 'unavailable'
  }

  const challenge = crypto.getRandomValues(new Uint8Array(32))
  const userId = crypto.getRandomValues(new Uint8Array(16))
  try {
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'ATI', id: location.hostname },
        user: { id: userId, name: 'ati-check', displayName: 'ATI' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'discouraged',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })
    return cred ? 'ok' : 'failed'
  } catch (e) {
    if (e instanceof DOMException && (e.name === 'SecurityError' || e.name === 'NotSupportedError')) {
      return 'unavailable'
    }
    return 'failed'
  }
}
