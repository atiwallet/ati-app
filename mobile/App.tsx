import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import CreateVaultScreen from './src/screens/CreateVaultScreen'
import HomeScreen from './src/screens/HomeScreen'
import LockScreen from './src/screens/LockScreen'
import { hasVault } from './src/lib/secureStore'
import { registerForPushNotificationsAsync, setupNotificationHandler } from './src/lib/notifications'
import { colors } from './src/theme'

type Phase = 'boot' | 'create' | 'lock' | 'home'

export default function App() {
  const [phase, setPhase] = useState<Phase>('boot')

  useEffect(() => {
    setupNotificationHandler()
    void registerForPushNotificationsAsync()
    void hasVault().then(exists => {
      setPhase(exists ? 'lock' : 'create')
    })
  }, [])

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      if (next !== 'active') {
        setPhase(current => (current === 'home' ? 'lock' : current))
      }
    })
    return () => sub.remove()
  }, [])

  const unlock = useCallback(() => setPhase('home'), [])
  const created = useCallback(() => setPhase('home'), [])

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style="light" />
        {phase === 'boot' ? (
          <View style={styles.boot}>
            <ActivityIndicator color={colors.gold} />
          </View>
        ) : null}
        {phase === 'create' ? <CreateVaultScreen onCreated={created} /> : null}
        {phase === 'lock' ? <LockScreen onUnlock={unlock} /> : null}
        {phase === 'home' ? <HomeScreen /> : null}
      </View>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
})
