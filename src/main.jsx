import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { AuthProvider } from '@/context/AuthContext'
import { ErrorState } from '@/components/Glass'
import './index.css'

// Keep a recovery path if a lazy chunk is unavailable after deployment.
class AppBoundary extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="wrap page">
        <ErrorState
          error="This page could not load. Reload to try again."
          retry={() => window.location.reload()}
        />
      </main>
    ) : (
      this.props.children
    )
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppBoundary>
      <AuthProvider>
        <App />
      </AuthProvider>
    </AppBoundary>
  </React.StrictMode>,
)
