import { useMemo, useState } from 'react'
import { Caret, Plus } from './Icons'
import { Sheet } from './Sheet'
import { useI18n } from './I18nProvider'
import { loadChosenRoute, saveChosenRoute } from '../lib/armorSettings'
import {
  DEFAULT_CUSTOM_DECIMALS,
  DEFAULT_NETWORK_ID,
  NETWORKS,
  addCustomToken,
  defaultToken,
  getNetwork,
  listTokens,
  networkChainId,
  pickTokenForNetwork,
  removeCustomToken,
  type NetworkId,
  type TokenInfo,
} from '../lib/tokens'

type SheetKind = 'network' | 'token' | 'add' | null

type Props = {
  networkId: NetworkId
  token: TokenInfo
  onNetworkChange: (networkId: NetworkId) => void
  onTokenChange: (token: TokenInfo) => void
}

export function useAssetSelection() {
  const initialNetwork = loadChosenRoute() ?? DEFAULT_NETWORK_ID
  const [networkId, setNetworkId] = useState<NetworkId>(initialNetwork)
  const [token, setToken] = useState<TokenInfo>(() => defaultToken(initialNetwork))

  const selectNetwork = (next: NetworkId) => {
    saveChosenRoute(next)
    setNetworkId(next)
    setToken(current => pickTokenForNetwork(next, current))
  }

  const selectToken = (next: TokenInfo) => {
    setToken(next)
  }

  const currentToken = useMemo(() => {
    const tokens = listTokens(networkId)
    return tokens.find(item => item.id === token.id) ?? pickTokenForNetwork(networkId, token)
  }, [networkId, token])

  return {
    networkId,
    token: currentToken,
    network: getNetwork(networkId),
    selectNetwork,
    selectToken,
  }
}

export default function TokenNetworkPicker({
  networkId,
  token,
  onNetworkChange,
  onTokenChange,
}: Props) {
  const { t } = useI18n()
  const network = getNetwork(networkId)
  const [sheet, setSheet] = useState<SheetKind>(null)
  const [query, setQuery] = useState('')
  const [customNetwork, setCustomNetwork] = useState<NetworkId>(networkId)
  const [contract, setContract] = useState('')
  const [symbol, setSymbol] = useState('')
  const [decimals, setDecimals] = useState(String(DEFAULT_CUSTOM_DECIMALS))
  const [formError, setFormError] = useState<string | null>(null)
  const [tokensTick, setTokensTick] = useState(0)

  const tokens = useMemo(() => {
    void tokensTick
    return listTokens(networkId)
  }, [networkId, tokensTick])
  const filtered = tokens.filter(item => {
    const needle = query.trim().toLowerCase()
    if (!needle) return true
    return item.symbol.toLowerCase().includes(needle) || item.name.toLowerCase().includes(needle)
  })

  const close = () => {
    setSheet(null)
    setQuery('')
    setFormError(null)
  }

  const openAdd = () => {
    setCustomNetwork(network.kind === 'evm' ? networkId : DEFAULT_NETWORK_ID)
    setContract('')
    setSymbol('')
    setDecimals(String(DEFAULT_CUSTOM_DECIMALS))
    setFormError(null)
    setSheet('add')
  }

  const submitCustom = () => {
    const result = addCustomToken({
      networkId: customNetwork,
      address: contract,
      symbol,
      decimals,
    })
    if (!result.ok) {
      const message = result.error === 'address'
        ? t('invalidContract')
        : result.error === 'symbol'
          ? t('invalidSymbol')
          : result.error === 'decimals'
            ? t('invalidDecimals')
            : result.error === 'duplicate'
              ? t('duplicateToken')
              : result.error === 'solana'
                ? t('customTokenEvmOnly')
                : t('invalidContract')
      setFormError(message)
      return
    }
    setTokensTick(value => value + 1)
    if (result.token.networkId !== networkId) onNetworkChange(result.token.networkId)
    onTokenChange(result.token)
    close()
  }

  return (
    <div className="asset-picker">
      <div className="asset-pills">
        <button
          type="button"
          className="asset-pill"
          data-testid="network-selector"
          onClick={() => setSheet('network')}
        >
          <span className="asset-pill-kicker">{t('network')}</span>
          <span className="asset-pill-value">
            {network.name}
            <Caret size={16} />
          </span>
        </button>
        <button
          type="button"
          className="asset-pill"
          data-testid="token-selector"
          onClick={() => setSheet('token')}
        >
          <span className="asset-pill-kicker">{t('token')}</span>
          <span className="asset-pill-value">
            {token.symbol}
            <Caret size={16} />
          </span>
        </button>
      </div>

      <Sheet open={sheet === 'network'} onClose={close} label={t('network')}>
        <div className="asset-picker-sheet">
        <div className="sheet-title">{t('network')}</div>
        <div className="asset-sheet-list">
          {NETWORKS.map(item => (
            <button
              type="button"
              key={item.id}
              className={`asset-sheet-row${item.id === networkId ? ' is-active' : ''}`}
              data-testid={`network-option-${item.id}`}
              onClick={() => {
                onNetworkChange(item.id)
                close()
              }}
            >
              <span className="asset-sheet-copy">
                <span className="asset-sheet-title">{item.name}</span>
                <span className="asset-sheet-desc">
                  {item.kind === 'solana'
                    ? t('solanaNetworkLabel')
                    : `${t('chainId')} ${networkChainId(item.id)}`}
                </span>
              </span>
              {item.id === networkId ? <span className="asset-sheet-check">✓</span> : null}
            </button>
          ))}
        </div>
        </div>
      </Sheet>

      <Sheet open={sheet === 'token'} onClose={close} label={t('token')}>
        <div className="asset-picker-sheet">
        <div className="sheet-title">{t('token')}</div>
        <input
          className="asset-input"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={t('searchTokens')}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <div className="asset-sheet-list">
          {filtered.length === 0 ? (
            <p className="sheet-panel-copy">{t('noTokensFound')}</p>
          ) : filtered.map(item => (
            <div key={item.id} className={`asset-sheet-row${item.id === token.id ? ' is-active' : ''}`}>
              <button
                type="button"
                className="asset-sheet-pick"
                data-testid={`token-option-${item.symbol}`}
                onClick={() => {
                  onTokenChange(item)
                  close()
                }}
              >
                <span className="asset-sheet-copy">
                  <span className="asset-sheet-title">{item.symbol}</span>
                  <span className="asset-sheet-desc">
                    {item.custom ? `${item.name} · ${t('customToken')}` : item.name}
                  </span>
                </span>
              </button>
              {item.custom ? (
                <button
                  type="button"
                  className="asset-remove"
                  data-testid={`remove-token-${item.symbol}`}
                  onClick={() => {
                    removeCustomToken(item.id)
                    setTokensTick(value => value + 1)
                    if (item.id === token.id) onTokenChange(defaultToken(networkId))
                  }}
                >
                  {t('removeToken')}
                </button>
              ) : item.id === token.id ? (
                <span className="asset-sheet-check">✓</span>
              ) : null}
            </div>
          ))}
        </div>
        <button type="button" className="asset-add-btn" data-testid="add-token" onClick={openAdd}>
          <Plus size={16} />
          {t('addToken')}
        </button>
        </div>
      </Sheet>

      <Sheet open={sheet === 'add'} onClose={close} label={t('addCustomToken')}>
        <div className="asset-picker-sheet">
        <div className="sheet-title">{t('addCustomToken')}</div>
        <p className="sheet-panel-copy">{t('customTokenLead')}</p>
        <label className="field-label">{t('network')}</label>
        <select
          className="asset-input"
          data-testid="custom-token-network"
          value={customNetwork}
          onChange={event => setCustomNetwork(event.target.value as NetworkId)}
        >
          {NETWORKS.filter(item => item.kind === 'evm').map(item => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
        <label className="field-label">{t('contractAddress')}</label>
        <input
          className="asset-input"
          data-testid="custom-token-address"
          value={contract}
          onChange={event => setContract(event.target.value)}
          placeholder="0x…"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <label className="field-label">{t('tokenSymbol')}</label>
        <input
          className="asset-input"
          data-testid="custom-token-symbol"
          value={symbol}
          onChange={event => setSymbol(event.target.value)}
          placeholder="USDT"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
        />
        <label className="field-label">{t('tokenDecimals')}</label>
        <input
          className="asset-input"
          data-testid="custom-token-decimals"
          value={decimals}
          onChange={event => setDecimals(event.target.value)}
          inputMode="numeric"
          placeholder={String(DEFAULT_CUSTOM_DECIMALS)}
        />
        {formError ? <p className="lock-err" role="alert">{formError}</p> : null}
        <button className="lock-btn" type="button" data-testid="custom-token-save" onClick={submitCustom}>
          {t('addToken')}
        </button>
        </div>
      </Sheet>
    </div>
  )
}
