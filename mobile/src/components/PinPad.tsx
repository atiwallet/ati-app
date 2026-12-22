import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors } from '../theme'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

type Props = {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  error?: boolean
}

export default function PinPad({ value, onChange, disabled, error }: Props) {
  const press = (digit: string) => {
    if (disabled || value.length >= 4) return
    onChange((value + digit).slice(0, 4))
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.slots}>
        {Array.from({ length: 4 }, (_, index) => (
          <View
            key={index}
            style={[
              styles.slot,
              value.length === index && styles.slotActive,
              value.length > index && styles.slotFilled,
              error && styles.slotError,
            ]}
          >
            <Text style={styles.slotText}>{value.length > index ? '•' : ''}</Text>
          </View>
        ))}
      </View>
      <View style={styles.keys}>
        {KEYS.map(key => (
          <Pressable key={key} style={styles.key} disabled={disabled} onPress={() => press(key)}>
            <Text style={styles.keyText}>{key}</Text>
          </Pressable>
        ))}
        <View style={styles.keySpacer} />
        <Pressable style={styles.key} disabled={disabled} onPress={() => press('0')}>
          <Text style={styles.keyText}>0</Text>
        </Pressable>
        <Pressable
          style={styles.key}
          disabled={disabled || !value}
          onPress={() => onChange(value.slice(0, -1))}
        >
          <Text style={styles.deleteText}>⌫</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignItems: 'center',
    flex: 1,
  },
  slots: {
    flexDirection: 'row',
    gap: 14,
  },
  slot: {
    width: 58,
    height: 58,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bar,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotActive: {
    borderColor: colors.gold,
  },
  slotFilled: {
    borderColor: 'rgba(195, 170, 116, 0.45)',
  },
  slotError: {
    borderColor: colors.danger,
  },
  slotText: {
    color: colors.gold,
    fontSize: 28,
    lineHeight: 32,
  },
  keys: {
    width: '100%',
    maxWidth: 360,
    marginTop: 'auto',
    paddingTop: 28,
    paddingBottom: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  key: {
    width: '30%',
    height: 54,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bar,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keySpacer: {
    width: '30%',
    height: 54,
  },
  keyText: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '500',
  },
  deleteText: {
    color: colors.text,
    fontSize: 22,
  },
})
