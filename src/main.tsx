import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import '@fontsource/inter/200.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/cormorant-garamond/600.css'
import './index.css'
import App from './App.tsx'
import CrashFallback, { CrashProbe } from './components/CrashFallback'
import { I18nProvider } from './components/I18nProvider'
import { applyLang, ensureLangPack, loadLang } from './lib/i18n'
import { applyQuantum, applyTheme, loadQuantum, loadTheme } from './lib/ui'
import { initSentry } from './lib/sentry'
import { loadCurtain } from './lib/armorSettings'
import { enableScreenshotProtection } from './lib/screenshot'
import { initPurchases } from './lib/purchases'
import { persistStorage, registerWorker } from './lib/pwa'
import { enforceHttps } from './lib/httpsGuard'
import { installScreenShareHook } from './lib/envCheck'

enforceHttps()
installScreenShareHook()
persistStorage()
registerWorker()
initSentry()
void initPurchases()
if (loadCurtain()) enableScreenshotProtection()
applyTheme(loadTheme())
applyQuantum(loadQuantum())
const bootLang = loadLang()
applyLang(bootLang)
void ensureLangPack(bootLang)
void import('./pages/Transfer')
void import('./pages/SafeGate')
void import('./pages/Safe')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <Sentry.ErrorBoundary fallback={<CrashFallback />}>
        <CrashProbe />
        <App />
      </Sentry.ErrorBoundary>
    </I18nProvider>
  </StrictMode>,
)
