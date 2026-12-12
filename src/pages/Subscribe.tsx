import HeaderLogo from '../components/HeaderLogo'

type Props = { onBack: () => void }

export default function Subscribe({ onBack }: Props) {
  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">订阅</h1>
      </header>
      <main className="sub-body">
        <p className="sub-placeholder">开通 PRO 后，单张支票不再受基础版 100U 限制。</p>
      </main>
    </div>
  )
}
