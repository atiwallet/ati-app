import { useEffect, useState } from 'react'
import { installPrompt, runInstallPrompt } from '../lib/pwa'

export default function AddToHome() {
  const [canInstall, setCanInstall] = useState(() => installPrompt() != null)

  useEffect(() => {
    const sync = () => setCanInstall(installPrompt() != null)
    window.addEventListener('ati-install', sync)
    return () => window.removeEventListener('ati-install', sync)
  }, [])

  return (
    <div className="gate-screen">
      <div className="gate-card">
        <h1 className="gate-title">添加到主屏幕</h1>
        <p className="gate-lead">请先把 ATI 添加到主屏幕，再从主屏幕图标打开，才能进入钱包。</p>
        <section className="gate-step">
          <h2>iPhone · Safari</h2>
          <p>点击底部「分享」→「添加到主屏幕」</p>
        </section>
        <section className="gate-step">
          <h2>Android · Chrome</h2>
          <p>菜单 →「添加到主屏幕 / 安装应用」</p>
        </section>
        {canInstall ? (
          <button className="lock-btn" type="button" onClick={() => void runInstallPrompt()}>
            安装应用
          </button>
        ) : null}
      </div>
    </div>
  )
}
