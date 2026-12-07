import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/200.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/900.css'
import './index.css'
import App from './App.tsx'
import { applyQuantum, applyTheme, loadQuantum, loadTheme } from './lib/ui'

applyTheme(loadTheme())
applyQuantum(loadQuantum())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
