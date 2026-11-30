import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'tldraw/tldraw.css'
import './design/fonts'
import './chrome/chrome.css'
import { App } from './App'
import { applyTheme } from './design/theme'
import { registerServiceWorker } from './pwa'

applyTheme('MODEL')

const root = document.getElementById('root')
if (!root) throw new Error('index.html is missing #root')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

registerServiceWorker()
