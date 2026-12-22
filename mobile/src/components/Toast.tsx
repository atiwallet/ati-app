import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors } from '../theme'

type Props = {
  message: string | null
  onHide: () => void
}

export default function Toast({ message, onHide }: Props) {
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(onHide, 1800)
    return () => clearTimeout(timer)
  }, [message, onHide])

  if (!message) return null

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <View style={styles.toast}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 128,
    alignItems: 'center',
    zIndex: 30,
  },
  toast: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bar,
  },
  text: {
    color: colors.text,
    fontSize: 13,
    letterSpacing: 0.3,
  },
})
