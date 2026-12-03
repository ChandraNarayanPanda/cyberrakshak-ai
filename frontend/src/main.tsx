import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { ServiceStatusProvider } from './context/ServiceStatusContext'
import ErrorBoundary from './components/ErrorBoundary'
import '@fontsource-variable/inter'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fullPage>
      <BrowserRouter>
        <ServiceStatusProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ServiceStatusProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
