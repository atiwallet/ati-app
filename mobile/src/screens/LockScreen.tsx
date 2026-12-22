import { useCallback, useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import PinPad from '../components/PinPad'
import { FaceIdIcon } from '../components/Icons'
import { authenticateWithBiometrics } from '../lib/biometrics'
import { verifyPin } from '../lib/pin'
import { loadVault } from '../lib/secureStore'
import { colors } from '../theme'

type Props = {
  onUnlock: () => void
}

export default function LockScreen({ onUnlock }: Props) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [faceIdEnabled, setFaceIdEnabled] = useState(false)

  const tryBiometrics = useCallback(async () => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = await authenticateWithBiometrics('Unlock ATI Wallet')
      if (result.success) onUnlock()
    } finally {
      setBusy(false)
    }
  }, [busy, onUnlock])

  useEffect(() => {
    let cancelled = false
    void loadVault().then(record => {
      if (cancelled || !record) return
      setFaceIdEnabled(record.faceIdEnabled)
      if (record.faceIdEnabled) {
        void authenticateWithBiometrics('Unlock ATI Wallet').then(result => {
          if (!cancelled && result.success) onUnlock()
        })
      }
    })
    return () => {
      cancelled = true
    }
  }, [onUnlock])

  const submit = async (value: string) => {
    if (busy || value.length !== 4) return
    setBusy(true)
    try {
      const record = await loadVault()
      if (!record || !verifyPin(value, record.pinSalt, record.pinHash)) {
        setError('密码错误，请重试')
        setPin('')
        return
      }
      onUnlock()
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <View style={styles.ghost} />
        <Text style={styles.topTitle}>锁屏</Text>
        <View style={styles.ghost} />
      </View>
      <View style={styles.body}>
        <Text style={styles.heading}>输入 4 位密码</Text>
        <Text style={styles.lead}>为您的钱包验证 4 位安全访问密码</Text>
        <PinPad
          value={pin}
          error={Boolean(error)}
          disabled={busy}
          onChange={value => {
            setError('')
            setPin(value)
            if (value.length === 4) void submit(value)
          }}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {faceIdEnabled ? (
          <Pressable style={styles.faceBtn} disabled={busy} onPress={() => void tryBiometrics()}>
            <FaceIdIcon />
            <Text style={styles.faceText}>使用面容 / 指纹解锁</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.foot}>请妥善保管您的密码，切勿泄露</Text>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  top: {
    height: 52,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
  },
  ghost: {
    width: 44,
    height: 44,
  },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 36,
    alignItems: 'center',
  },
  heading: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
  },
  lead: {
    color: colors.mute,
    fontSize: 13,
    marginTop: 10,
    marginBottom: 28,
  },
  error: {
    color: colors.danger,
    marginTop: 12,
  },
  faceBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  faceText: {
    color: colors.gold,
    fontSize: 14,
  },
  foot: {
    textAlign: 'center',
    color: colors.mute,
    fontSize: 12,
    marginBottom: 18,
  },
})
