import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Toast from '../components/Toast'
import {
  Card,
  Caret,
  Deposit,
  Explore,
  Eye,
  HomeIcon,
  More,
  Plus,
  Pump,
  Scan,
  Search,
  Send,
  Share,
  Swap,
  TokenCircle,
  TokenDiamond,
  TokenTriangle,
  Topup,
  User,
} from '../components/Icons'
import { colors } from '../theme'

const ACTIONS = [
  { key: 'receive', label: '入账', Icon: Deposit },
  { key: 'gas', label: '加油站', Icon: Pump },
  { key: 'send', label: '发送', Icon: Send, accent: true },
  { key: 'topup', label: '充值', Icon: Topup },
  { key: 'swap', label: '兑换', Icon: Swap },
  { key: 'more', label: '更多', Icon: More },
] as const

const TOKENS = [
  { name: 'USDT', sub: 'Tether', amount: '0.00', Icon: TokenCircle },
  { name: 'BTC', sub: 'Bitcoin', amount: '0.00', Icon: TokenDiamond },
  { name: 'ETH', sub: 'Ethereum', amount: '0.00', Icon: TokenTriangle },
] as const

export default function HomeScreen() {
  const [visible, setVisible] = useState(true)
  const [toast, setToast] = useState<string | null>(null)

  const soon = () => setToast('Coming soon')

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.topbar}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>ATI</Text>
          </View>
          <Pressable style={styles.walletName} onPress={soon}>
            <Text style={styles.walletKind}>钱包 </Text>
            <Text style={styles.walletTitle}>Ati 1</Text>
            <Caret />
          </Pressable>
        </View>
        <View style={styles.brandIcons}>
          <Pressable style={styles.iconHit} onPress={soon}>
            <Search />
          </Pressable>
          <Pressable style={styles.iconHit} onPress={soon}>
            <Scan />
          </Pressable>
          <Pressable style={styles.iconHit} onPress={soon}>
            <Share color={colors.gold} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable style={styles.balLabel} onPress={() => setVisible(v => !v)}>
          <Text style={styles.balLabelText}>可用余额</Text>
          <Eye open={visible} />
        </Pressable>
        <View style={styles.balanceValue}>
          <Text style={styles.amount}>{visible ? '0.00' : '••••'}</Text>
          {visible ? <Text style={styles.unit}>USDT</Text> : null}
        </View>
        {visible ? <Text style={styles.fiat}>≈ $0.00</Text> : null}

        <View style={styles.actions}>
          {ACTIONS.map(({ key, label, Icon, ...rest }) => {
            const accent = 'accent' in rest && rest.accent
            return (
              <Pressable key={key} style={styles.action} onPress={soon}>
                <Icon color={accent ? colors.gold : colors.text} />
                <Text style={styles.actionLabel}>{label}</Text>
              </Pressable>
            )
          })}
        </View>

        <View style={styles.tokenHead}>
          <Text style={styles.tokenHeadText}>代币</Text>
          <Pressable style={styles.plus} onPress={soon}>
            <Plus />
          </Pressable>
        </View>
        <View style={styles.tokens}>
          {TOKENS.map(({ name, sub, amount, Icon }) => (
            <View key={name} style={styles.token}>
              <Icon />
              <View style={styles.tokenCopy}>
                <Text style={styles.tokenName}>{name}</Text>
                <Text style={styles.tokenSub}>{sub}</Text>
              </View>
              <Text style={styles.tokenAmt}>{visible ? amount : '••••'}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.bottombar}>
        <Pressable style={styles.tab}>
          <HomeIcon filled color={colors.text} />
          <Text style={[styles.tabText, styles.tabActive]}>Home</Text>
          <View style={styles.tabUnderline} />
        </Pressable>
        <Pressable style={styles.tab} onPress={soon}>
          <Explore color={colors.mute} />
          <Text style={styles.tabText}>Explore</Text>
        </Pressable>
        <Pressable style={styles.tabMid} onPress={soon}>
          <View style={styles.orb}>
            <Text style={styles.orbText}>ATI</Text>
          </View>
        </Pressable>
        <Pressable style={styles.tab} onPress={soon}>
          <Card color={colors.mute} />
          <Text style={styles.tabText}>Omni</Text>
        </Pressable>
        <Pressable style={styles.tab} onPress={soon}>
          <User color={colors.mute} />
          <Text style={styles.tabText}>Me</Text>
        </Pressable>
      </View>

      <Toast message={toast} onHide={() => setToast(null)} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topbar: {
    minHeight: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.bg,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  logo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: colors.gold,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  walletName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  walletKind: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '500',
  },
  walletTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  brandIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconHit: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 130,
  },
  balLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balLabelText: {
    color: colors.mute,
    fontSize: 13,
    letterSpacing: 0.4,
  },
  balanceValue: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  amount: {
    color: colors.text,
    fontSize: 40,
    fontWeight: '700',
  },
  unit: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  fiat: {
    marginTop: 8,
    color: colors.mute,
    fontSize: 17,
  },
  actions: {
    marginTop: 28,
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: colors.line,
  },
  action: {
    width: '33.333%',
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
  },
  actionLabel: {
    color: colors.text,
    fontSize: 13,
  },
  tokenHead: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tokenHeadText: {
    color: colors.mute,
    fontSize: 13,
    letterSpacing: 1.4,
  },
  plus: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokens: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  token: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  tokenCopy: {
    flex: 1,
  },
  tokenName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  tokenSub: {
    color: colors.mute,
    fontSize: 12,
    marginTop: 2,
  },
  tokenAmt: {
    color: colors.mute,
    fontSize: 15,
  },
  bottombar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 110,
    paddingTop: 10,
    paddingBottom: 18,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-around',
    backgroundColor: colors.bar,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  tab: {
    alignItems: 'center',
    minWidth: 48,
    paddingTop: 10,
    gap: 4,
  },
  tabMid: {
    alignItems: 'center',
    width: 56,
  },
  tabText: {
    color: colors.mute,
    fontSize: 11,
  },
  tabActive: {
    color: colors.text,
  },
  tabUnderline: {
    marginTop: 2,
    width: 18,
    height: 1,
    backgroundColor: colors.text,
  },
  orb: {
    width: 56,
    height: 56,
    marginTop: -14,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: colors.gold,
    backgroundColor: colors.orb,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbText: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
})
