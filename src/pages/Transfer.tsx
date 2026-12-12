import HeaderLogo from '../components/HeaderLogo'
type Props = { onBack: () => void }

export default function Transfer({ onBack }: Props) {
  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">普通转账</h1>
      </header>
      <main className="sub-body">
        <p className="sub-placeholder">转账功能即将开放</p>
      </main>
    </div>
  )
}
