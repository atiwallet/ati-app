import * as LocalAuthentication from 'expo-local-authentication'

export type BiometricAvailability = {
  hardware: boolean
  enrolled: boolean
  available: boolean
}

export async function getBiometricAvailability(): Promise<BiometricAvailability> {
  const hardware = await LocalAuthentication.hasHardwareAsync()
  const enrolled = hardware ? await LocalAuthentication.isEnrolledAsync() : false
  return {
    hardware,
    enrolled,
    available: hardware && enrolled,
  }
}

export async function authenticateWithBiometrics(promptMessage = 'Unlock ATI Wallet') {
  const availability = await getBiometricAvailability()
  if (!availability.available) {
    return { success: false as const, error: 'not_available' as const }
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
    fallbackLabel: 'Use PIN',
  })

  if (result.success) return { success: true as const }
  return { success: false as const, error: result.error }
}
