import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
// Polices embarquées dans le build : aucune requête réseau (application hors ligne).
import '@fontsource-variable/lexend'
import '@fontsource/jetbrains-mono/400.css'
import './index.css'
import { estTelephone } from './lib/synchro'
// Téléphone : service worker pour l'usage sans Wi-Fi. Il n'existe qu'en contexte sécurisé
// (Android avec l'adresse du PC autorisée dans Chrome) ; ailleurs l'appli marche sans.
if (estTelephone() && 'serviceWorker' in navigator && window.isSecureContext)
  void navigator.serviceWorker.register('./sw.js').catch(() => {})
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
)
