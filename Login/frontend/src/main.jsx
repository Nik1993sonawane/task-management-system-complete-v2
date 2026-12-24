import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

class RootErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Application render failed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return <main style={{ minHeight: '100vh', padding: 32, color: '#7f1d1d', background: '#fff7f7', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ margin: '0 0 12px', fontSize: 22 }}>This page could not be loaded</h1>
      <p style={{ margin: 0 }}>Refresh the page. If it continues, share this error with support:</p>
      {import.meta.env.DEV && <pre style={{ overflow: 'auto', marginTop: 16, padding: 16, background: '#fee2e2', whiteSpace: 'pre-wrap' }}>{String(this.state.error?.stack || this.state.error)}</pre>}
    </main>
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RootErrorBoundary><App /></RootErrorBoundary>
  </StrictMode>,
)
