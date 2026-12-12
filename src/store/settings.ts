import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { useConsent } from './consent'
import type { QualityLevel } from '../lib/media/types'
import { canPickFolder } from '../lib/output'

export interface Settings {
  quality: QualityLevel
  /**
   * por defecto cada video queda listo para descargarse a la carpeta de descargas del navegador. guardar
   * directo en una carpeta elegida es opcional y sirve para lotes de muchos gigas.
   */
  save: 'folder' | 'download'
}

export const DEFAULT_SETTINGS: Settings = {
  quality: 'same',
  save: 'download',
}

interface SettingsState {
  settings: Settings
  patch: (p: Partial<Settings>) => void
  reset: () => void
}

// los ajustes se recuerdan entre visitas solo si la persona lo permitió en las preferencias de cookies
const gatedStorage = {
  getItem: (key: string) => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key: string, value: string) => {
    try {
      if (useConsent.getState().settings) localStorage.setItem(key, value)
    } catch {
      /* con el almacenamiento bloqueado los ajustes solo rigen durante la visita */
    }
  },
  removeItem: (key: string) => {
    try {
      localStorage.removeItem(key)
    } catch {
      /* no hay nada que borrar */
    }
  },
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      patch: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      reset: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    {
      name: 'unhevc-settings',
      storage: createJSONStorage(() => gatedStorage),
      // en la versión 1 el destino por defecto era una carpeta. al pasar a la 2 todos vuelven a la descarga normal
      version: 2,
      migrate: (saved) => {
        const s = (saved ?? {}) as Partial<SettingsState>
        return { ...s, settings: { ...DEFAULT_SETTINGS, ...(s.settings ?? {}), save: 'download' } } as SettingsState
      },
      // si en este navegador no se puede elegir carpeta, lo guardado en otro no aplica
      merge: (saved, current) => {
        const s = { ...current.settings, ...((saved as Partial<SettingsState>)?.settings ?? {}) }
        if (!canPickFolder) s.save = 'download'
        return { ...current, settings: s }
      },
    },
  ),
)
