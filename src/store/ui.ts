import { create } from 'zustand'

export type Theme = 'light' | 'dark'
export type Lang = 'es' | 'en'

function readTheme(): Theme {
  try {
    const t = localStorage.getItem('unhevc-theme')
    if (t === 'light' || t === 'dark') return t
  } catch {
    /* sin almacenamiento se usa el tema claro */
  }
  return 'light'
}

function readLang(): Lang {
  try {
    const l = localStorage.getItem('unhevc-lang')
    if (l === 'es' || l === 'en') return l
  } catch {
    /* igual que arriba */
  }
  // el sitio parte en español, y quien lo prefiera cambia a inglés con un clic
  return 'es'
}

interface UiState {
  theme: Theme
  lang: Lang
  setTheme: (t: Theme) => void
  setLang: (l: Lang) => void
}

export const useUi = create<UiState>((set) => ({
  theme: readTheme(),
  lang: readLang(),
  setTheme: (theme) => {
    const root = document.documentElement
    root.classList.add('theme-fade')
    window.setTimeout(() => root.classList.remove('theme-fade'), 500)
    root.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('unhevc-theme', theme)
    } catch {
      /* no pasa nada si no se puede recordar */
    }
    set({ theme })
  },
  setLang: (lang) => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('unhevc-lang', lang)
    } catch {
      /* igual que arriba */
    }
    set({ lang })
  },
}))
