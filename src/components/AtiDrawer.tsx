import { useI18n } from './I18nProvider'

type Props = {
  open: boolean
  onClose: () => void
  onAccount: () => void
  onMain: () => void
  onTunnel: () => void
  onCard: () => void
  onExplore: () => void
  onSettings: () => void
  onHelp: () => void
  onLogout: () => void
}

export default function AtiDrawer({
  open,
  onClose,
  onAccount,
  onMain,
  onTunnel,
  onCard,
  onExplore,
  onSettings,
  onHelp,
  onLogout,
}: Props) {
  const { t } = useI18n()
  const rows = [
    { key: 'account', label: t('account'), onClick: onAccount },
    { key: 'main', label: t('defaultHomeMain'), onClick: onMain },
    { key: 'tunnel', label: t('defaultHomeVault'), onClick: onTunnel },
    { key: 'card', label: t('card'), onClick: onCard },
    { key: 'explore', label: t('explore'), onClick: onExplore },
    { key: 'settings', label: t('settings'), onClick: onSettings },
    { key: 'help', label: t('help'), onClick: onHelp },
  ] as const

  const run = (action: () => void) => {
    onClose()
    action()
  }

  return (
    <div className={`profile-drawer-layer${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <button type="button" className="profile-drawer-scrim" aria-label={t('back')} onClick={onClose} />
      <aside className="profile-drawer" role="dialog" aria-modal="true" aria-label="#ATI">
        <p className="profile-drawer-brand">#ATI</p>
        <div className="profile-drawer-rule" />
        {rows.map(row => (
          <button
            key={row.key}
            type="button"
            className="profile-drawer-row"
            onClick={() => run(row.onClick)}
          >
            <span>{row.label}</span>
          </button>
        ))}
        <button
          type="button"
          className="profile-drawer-logout"
          onClick={() => run(onLogout)}
        >
          {t('logout')}
        </button>
      </aside>
    </div>
  )
}
