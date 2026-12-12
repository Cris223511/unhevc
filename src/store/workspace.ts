import { create } from 'zustand'
import type { Skipped } from '../lib/intake'
import type { Destination } from '../lib/output'
import type { Engine, MediaInfo, Plan } from '../lib/media/types'

export type Status =
  /** se está leyendo la cabecera */
  | 'probing'
  /** necesita conversión y espera su turno */
  | 'ready'
  /** ya es un MP4 con H.264, Windows lo abre tal como está */
  | 'compatible'
  | 'working'
  | 'done'
  | 'error'
  | 'canceled'

export interface Item {
  id: string
  file: File
  folder: string
  status: Status
  info?: MediaInfo
  plan?: Plan
  /** 0 a 1 mientras se convierte */
  progress: number
  /** segundos del video ya procesados */
  seconds: number
  engine?: Engine
  thumb?: string
  out?: { name: string; size: number; handle: FileSystemFileHandle | null; blob?: Blob; ms: number }
  /** clave del motivo del error, que la interfaz traduce */
  error?: string
}

/** cifras de la tanda en curso, para la barra general y el tiempo restante */
export interface Run {
  startedAt: number
  /** segundos de video que suma la tanda completa */
  totalSeconds: number
  /** segundos de video de los que ya terminaron */
  doneSeconds: number
  total: number
  done: number
  failed: number
  /** bytes escritos entre todos los resultados */
  written: number
  currentId: string | null
  finishedAt?: number
}

interface WorkspaceState {
  items: Item[]
  /** posición de cada elemento en la lista, para actualizarlo sin recorrerla entera */
  index: Map<string, number>
  skipped: Skipped[]
  run: Run | null
  running: boolean
  dest: Destination | null
  /** nombre de la carpeta elegida, para mostrarlo */
  destName: string
  addItems: (items: Item[], skipped: Skipped[]) => void
  update: (id: string, patch: Partial<Item>) => void
  remove: (id: string) => void
  clear: () => void
  setRun: (run: Run | null) => void
  patchRun: (patch: Partial<Run>) => void
  setRunning: (v: boolean) => void
  setDest: (dest: Destination | null, name?: string) => void
}

const reindex = (items: Item[]) => new Map(items.map((it, i) => [it.id, i]))

export const useWorkspace = create<WorkspaceState>((set, get) => ({
  items: [],
  index: new Map(),
  skipped: [],
  run: null,
  running: false,
  dest: null,
  destName: '',
  addItems: (items, skipped) =>
    set((s) => {
      // un mismo archivo soltado dos veces no se repite en la lista
      const seen = new Set(s.items.map((i) => `${i.folder}/${i.file.name}:${i.file.size}:${i.file.lastModified}`))
      const fresh = items.filter((i) => {
        const key = `${i.folder}/${i.file.name}:${i.file.size}:${i.file.lastModified}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      const all = [...s.items, ...fresh]
      return { items: all, index: reindex(all), skipped: [...s.skipped, ...skipped] }
    }),
  update: (id, patch) =>
    set((s) => {
      const i = s.index.get(id)
      if (i === undefined) return s
      const items = s.items.slice()
      items[i] = { ...items[i], ...patch }
      return { items }
    }),
  remove: (id) =>
    set((s) => {
      const it = s.items.find((x) => x.id === id)
      if (it?.thumb) URL.revokeObjectURL(it.thumb)
      const items = s.items.filter((x) => x.id !== id)
      return { items, index: reindex(items) }
    }),
  clear: () => {
    for (const it of get().items) if (it.thumb) URL.revokeObjectURL(it.thumb)
    set({ items: [], index: new Map(), skipped: [], run: null })
  },
  setRun: (run) => set({ run }),
  patchRun: (patch) => set((s) => (s.run ? { run: { ...s.run, ...patch } } : s)),
  setRunning: (running) => set({ running }),
  setDest: (dest, name = '') => set({ dest, destName: name }),
}))

export const getItem = (id: string) => {
  const s = useWorkspace.getState()
  const i = s.index.get(id)
  return i === undefined ? undefined : s.items[i]
}
