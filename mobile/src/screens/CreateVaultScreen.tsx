import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { SafeAreaView } from 'react-native-safe-area-context'
import PinPad from '../components/PinPad'
import { BackIcon } from '../components/Icons'
import { authenticateWithBiometrics, getBiometricAvailability } from '../lib/biometrics'
import { deriveEthAddress } from '../lib/hd'
import { generateEnglishMnemonic, isValidEnglishMnemonic, normalizeMnemonic, splitMnemonic } from '../lib/mnemonic'
import { createPinSalt, hashPin, isFourDigitPin } from '../lib/pin'
import { saveVault } from '../lib/secureStore'
import { colors } from '../theme'

type Step = 'welcome' | 'backup' | 'import' | 'pin' | 'confirm' | 'face'

type Props = {
  onCreated: () => void
}

export default function CreateVaultScreen({ onCreated }: Props) {
  const [step, setStep] = useState<Step>('welcome')
  const [mnemonic, setMnemonic] = useState('')
  const [importText, setImportText] = useState('')
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [faceIdEnabled, setFaceIdEnabled] = useState(false)
  const [biometricsAvailable, setBiometricsAvailable] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const words = useMemo(() => splitMnemonic(mnemonic), [mnemonic])

  useEffect(() => {
    void getBiometricAvailability().then(result => {
      setBiometricsAvailable(result.available)
    })
  }, [])

  const startCreate = () => {
    setError('')
    setMnemonic(generateEnglishMnemonic())
    setCopied(false)
    setStep('backup')
  }

  const startImport = () => {
    setError('')
    setImportText('')
    setStep('import')
  }

  const confirmImport = () => {
    const phrase = normalizeMnemonic(importText)
    if (!isValidEnglishMnemonic(phrase)) {
      setError('请输入有效的 12 位英文助记词')
      return
    }
    setMnemonic(phrase)
    setPin('')
    setConfirm('')
    setError('')
    setStep('pin')
  }

  const copyMnemonic = async () => {
    await Clipboard.setStringAsync(mnemonic, { android: { isSensitive: true } })
    setCopied(true)
  }

  const persist = async () => {
    if (!isFourDigitPin(pin) || pin !== confirm) {
      setError('两次密码不一致，请重新确认')
      setConfirm('')
      setStep('confirm')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (faceIdEnabled) {
        const auth = await authenticateWithBiometrics('Enable Face ID for ATI Wallet')
        if (!auth.success) {
          setFaceIdEnabled(false)
        }
      }
      const salt = createPinSalt()
      await saveVault({
        mnemonic: normalizeMnemonic(mnemonic),
        pinSalt: salt,
        pinHash: hashPin(pin, salt),
        faceIdEnabled,
        address: deriveEthAddress(mnemonic),
      })
      onCreated()
    } catch {
      setError('创建失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        {step === 'welcome' ? (
          <View style={styles.backGhost} />
        ) : (
          <Pressable
            style={styles.back}
            onPress={() => {
              setError('')
              if (step === 'backup' || step === 'import') setStep('welcome')
              else if (step === 'pin') setStep(words.length ? (importText ? 'import' : 'backup') : 'welcome')
              else if (step === 'confirm') {
                setConfirm('')
                setStep('pin')
              } else if (step === 'face') setStep('confirm')
            }}
          >
            <BackIcon />
          </Pressable>
        )}
        <Text style={styles.topTitle}>建库</Text>
        <View style={styles.backGhost} />
      </View>

      {step === 'welcome' ? (
        <View style={styles.body}>
          <Text style={styles.brand}>ATI</Text>
          <Text style={styles.heading}>创建钱包</Text>
          <Text style={styles.lead}>生成 12 位英文助记词，或导入已有助记词。种子只保存在本机安全存储中。</Text>
          <Pressable style={styles.primary} onPress={startCreate}>
            <Text style={styles.primaryText}>创建新钱包</Text>
          </Pressable>
          <Pressable style={styles.secondary} onPress={startImport}>
            <Text style={styles.secondaryText}>导入助记词</Text>
          </Pressable>
        </View>
      ) : null}

      {step === 'backup' ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.heading}>备份助记词</Text>
          <Text style={styles.lead}>请按顺序抄写这 12 个单词。不要截图，也不要保存在联网设备上。</Text>
          <View style={styles.wordGrid}>
            {words.map((word, index) => (
              <View key={`${word}-${index}`} style={styles.wordCell}>
                <Text style={styles.wordIndex}>{index + 1}</Text>
                <Text style={styles.wordText}>{word}</Text>
              </View>
            ))}
          </View>
          <Pressable style={styles.secondary} onPress={() => void copyMnemonic()}>
            <Text style={styles.secondaryText}>{copied ? '已复制' : '复制助记词'}</Text>
          </Pressable>
          <Pressable
            style={styles.primary}
            onPress={() => {
              setPin('')
              setConfirm('')
              setStep('pin')
            }}
          >
            <Text style={styles.primaryText}>我已备份，继续</Text>
          </Pressable>
        </ScrollView>
      ) : null}

      {step === 'import' ? (
        <View style={styles.body}>
          <Text style={styles.heading}>导入钱包</Text>
          <Text style={styles.lead}>输入 12 位英文助记词，单词之间用空格分隔。</Text>
          <TextInput
            style={[styles.input, error ? styles.inputError : null]}
            value={importText}
            onChangeText={value => {
              setImportText(value)
              setError('')
            }}
            placeholder="twelve word mnemonic"
            placeholderTextColor={colors.mute}
            autoCapitalize="none"
            autoCorrect={false}
            multiline
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable style={styles.primary} onPress={confirmImport}>
            <Text style={styles.primaryText}>下一步</Text>
          </Pressable>
        </View>
      ) : null}

      {step === 'pin' || step === 'confirm' ? (
        <View style={styles.pinBody}>
          <Text style={styles.heading}>{step === 'confirm' ? '确认 4 位密码' : '设置 4 位密码'}</Text>
          <Text style={styles.lead}>
            {step === 'confirm' ? '请再次输入以确认 4 位密码' : '为您的钱包设置 4 位安全访问密码'}
          </Text>
          <PinPad
            value={step === 'confirm' ? confirm : pin}
            error={Boolean(error)}
            disabled={busy}
            onChange={value => {
              setError('')
              if (step === 'pin') {
                setPin(value)
                if (value.length === 4) {
                  setConfirm('')
                  setStep('confirm')
                }
                return
              }
              setConfirm(value)
              if (value.length === 4) {
                if (value !== pin) {
                  setError('两次密码不一致，请重新确认')
                  setConfirm('')
                  return
                }
                setStep('face')
              }
            }}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      ) : null}

      {step === 'face' ? (
        <View style={styles.body}>
          <Text style={styles.heading}>面容解锁</Text>
          <Text style={styles.lead}>可选择启用 Face ID / 指纹，在锁屏时快速打开钱包。</Text>
          <View style={styles.faceRow}>
            <Text style={styles.faceLabel}>启用生物识别</Text>
            <Switch
              value={faceIdEnabled}
              onValueChange={setFaceIdEnabled}
              disabled={!biometricsAvailable}
              trackColor={{ false: colors.line, true: colors.goldDeep }}
              thumbColor={faceIdEnabled ? colors.gold : colors.mute}
            />
          </View>
          {!biometricsAvailable ? (
            <Text style={styles.lead}>当前设备未录入面容或指纹，可稍后在系统设置中开启。</Text>
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable style={styles.primary} disabled={busy} onPress={() => void persist()}>
            {busy ? <ActivityIndicator color={colors.bg} /> : <Text style={styles.primaryText}>进入钱包</Text>}
          </Pressable>
        </View>
      ) : null}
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
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backGhost: {
    width: 44,
    height: 44,
  },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 36,
  },
  pinBody: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 36,
    alignItems: 'center',
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 32,
  },
  brand: {
    color: colors.gold,
    fontSize: 14,
    letterSpacing: 4,
    marginBottom: 12,
  },
  heading: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 10,
  },
  lead: {
    color: colors.mute,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 24,
  },
  primary: {
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: {
    color: colors.bg,
    fontSize: 16,
    fontWeight: '700',
  },
  secondary: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  secondaryText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  wordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  wordCell: {
    width: '47%',
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bar,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordIndex: {
    color: colors.gold,
    width: 18,
    fontSize: 13,
  },
  wordText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bar,
    color: colors.text,
    padding: 14,
    fontSize: 16,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  inputError: {
    borderColor: colors.danger,
  },
  error: {
    color: colors.danger,
    marginTop: 12,
    textAlign: 'center',
  },
  faceRow: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  faceLabel: {
    color: colors.text,
    fontSize: 16,
  },
})
