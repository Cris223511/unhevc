import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

// la página aparece con un fundido cuando las tipografías están listas, pero si tardan demasiado se muestra igual
const reveal = () => document.documentElement.classList.add('ready')
const sample = 'Abre en Windows los videos de tu celular. áéíóúñ ¿?'
Promise.race([
  Promise.all([
    document.fonts.load('800 1em "Schibsted Grotesk Variable"', sample),
    document.fonts.load('400 1em "Figtree Variable"', sample),
    document.fonts.load('600 1em "Figtree Variable"', sample),
  ]),
  new Promise((ok) => setTimeout(ok, 1800)),
]).then(reveal, reveal)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
