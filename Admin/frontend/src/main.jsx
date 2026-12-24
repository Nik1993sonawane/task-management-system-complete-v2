import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Admin app could not start: missing #root element.')
}

try {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
} catch (error) {
  console.error('Admin app failed to mount:', error)
  rootElement.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#f1f5f8;color:#0b1d2d;font:16px Arial,sans-serif"><section style="max-width:620px;padding:28px;border:1px solid #d5dce3;border-radius:16px;background:white;box-shadow:0 12px 36px #0b1d2d18"><h1 style="margin:0 0 10px;font-size:24px">Admin dashboard could not load</h1><p style="margin:0;color:#657586">Check the browser console for the startup error, then reload after fixing it.</p></section></main>'
}
