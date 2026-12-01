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
// Make photos harder to save or copy: no right-click / long-press menu and no dragging.
const holdsImage = el => !!el && (el.tagName === 'IMG' || !!el.querySelector?.('img'))
document.addEventListener('contextmenu', e => {
  if (holdsImage(e.target)) e.preventDefault()
})
document.addEventListener('dragstart', e => {
  if (e.target.tagName === 'IMG') e.preventDefault()
})
createRoot(document.getElementById('root')).render(<React.StrictMode><BrowserRouter><StoreProvider><App/></StoreProvider></BrowserRouter></React.StrictMode>)