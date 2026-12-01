import React from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import App from './App'
import {StoreProvider} from './context/StoreContext'
import './index.css'
// Start the connection to the API (and its TLS handshake) as early as possible.
try {
  const apiUrl = import.meta.env.VITE_API_URL
  if (apiUrl) {
    const link = document.createElement('link')
    link.rel = 'preconnect'
    link.href = new URL(apiUrl).origin
    link.crossOrigin = ''
    document.head.appendChild(link)
  }
} catch {}
createRoot(document.getElementById('root')).render(<React.StrictMode><BrowserRouter><StoreProvider><App/></StoreProvider></BrowserRouter></React.StrictMode>)