import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { FolderPlus, Plus, Settings2, Trash2 } from 'lucide-react'
import { RunCard } from './RunCard'
import { VideoRow } from './VideoRow'
import { SettingsPanel } from './SettingsPanel'
import { PreviewModal } from './PreviewModal'
import { SkippedPanel } from './SkippedPanel'
import { useWorkspace, type Item, type Status } from '../store/workspace'
import { useLocale, useT } from '../i18n'

type Filter = 'all' | 'pending' | 'done' | 'compatible' | 'errors'

const MATCH: Record<Filter, (s: Status) => boolean> = {
  all: () => true,
  pending: (s) => s === 'ready' || s === 'working' || s === 'canceled' || s === 'probing',
  done: (s) => s === 'done',
  compatible: (s) => s === 'compatible',
  errors: (s) => s === 'error',
}

/** el área de trabajo que reemplaza a la portada en cuanto hay videos en la lista */
export function Workspace({ openFiles, openFolder }: { openFiles: () => void; openFolder: () => void }) {
  const t = useT()
  const locale = useLocale()
  const items = useWorkspace((s) => s.items)
  const running = useWorkspace((s) => s.running)
  const dest = useWorkspace((s) => s.dest)
  const clear = useWorkspace((s) => s.clear)
  const [filter, setFilter] = useState<Filter>('all')
  const [settings, setSettings] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  const counts = useMemo(() => {
    const c: Record<Status, number> = { probing: 0, ready: 0, compatible: 0, working: 0, done: 0, error: 0, canceled: 0 }
    for (const it of items) c[it.status]++
    return c
  }, [items])
  const pending = counts.ready + counts.canceled
  const compatibleOnly = counts.compatible === items.length && items.length > 0

  const shown = useMemo(() => (filter === 'all' ? items : items.filter((i) => MATCH[filter](i.status))), [items, filter])
  const filters: { key: Filter; n: number }[] = [
    { key: 'all', n: items.length },
    { key: 'pending', n: pending + counts.working + counts.probing },
    { key: 'done', n: counts.done },
    { key: 'compatible', n: counts.compatible },
    { key: 'errors', n: counts.error },
  ]

  const closeSettings = useCallback(() => setSettings(false), [])
  const closePreview = useCallback(() => setPreview(null), [])

  return (
    <section className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{t('work.videos', { count: items.length })}</h1>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            {counts.probing > 0 && <span className="chip bg-sunken text-muted">{t('work.reading', { count: counts.probing, n: counts.probing.toLocaleString(locale) })}</span>}
            {pending > 0 && <span className="chip bg-brand-soft text-brand">{t('work.toConvert', { count: pending, n: pending.toLocaleString(locale) })}</span>}
            {counts.compatible > 0 && <span className="chip bg-good-soft text-good">{t('work.compatible', { count: counts.compatible, n: counts.compatible.toLocaleString(locale) })}</span>}
            {counts.done > 0 && <span className="chip bg-good-soft text-good">{t('work.converted', { count: counts.done, n: counts.done.toLocaleString(locale) })}</span>}
            {counts.error > 0 && <span className="chip bg-bad-soft text-bad">{t('work.failed', { count: counts.error, n: counts.error.toLocaleString(locale) })}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost h-10" onClick={openFiles} aria-label={t('work.addFiles')}>
            <Plus size={16} /> <span className="hidden sm:inline">{t('work.addFiles')}</span>
          </button>
          <button className="btn-ghost h-10" onClick={openFolder} aria-label={t('work.addFolder')}>
            <FolderPlus size={16} /> <span className="hidden sm:inline">{t('work.addFolder')}</span>
          </button>
          <button className="btn-ghost h-10 w-10 px-0" onClick={() => setSettings(true)} aria-label={t('work.settings')} data-tip={t('work.settings')}>
            <Settings2 size={17} />
          </button>
          <button className="btn-ghost h-10 w-10 px-0" onClick={clear} disabled={running} aria-label={t('work.clear')} data-tip={t('work.clear')}>
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="mt-6">
        <RunCard pending={pending} compatibleOnly={compatibleOnly} />
      </div>

      <SkippedPanel />

      <div className="mt-6 flex flex-wrap gap-1.5" role="tablist">
        {filters.map(({ key, n }) =>
          key !== 'all' && !n ? null : (
            <button
              key={key}
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors ${filter === key ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-sunken hover:text-ink'}`}
            >
              {t(`work.filter${key[0].toUpperCase()}${key.slice(1)}`)} <span className="ml-1 font-mono text-xs opacity-70">{n.toLocaleString(locale)}</span>
            </button>
          ),
        )}
      </div>

      <List items={shown} running={running} downloadable={dest?.kind !== 'folder'} onPlay={setPreview} empty={t('work.empty')} />

      <SettingsPanel open={settings} onClose={closeSettings} locked={running} />
      <PreviewModal id={preview} onClose={closePreview} />
    </section>
  )
}

/** lista virtual que solo monta las filas visibles, así aguanta miles de videos sin volverse lenta */
function List({ items, running, downloadable, onPlay, empty }: { items: Item[]; running: boolean; downloadable: boolean; onPlay: (id: string) => void; empty: string }) {
  const parent = useRef<HTMLDivElement>(null)
  // la lista empieza más abajo de la página, y esa distancia cambia cuando la tarjeta de arriba crece o se encoge
  const [margin, setMargin] = useState(0)
  useLayoutEffect(() => {
    const top = parent.current ? parent.current.getBoundingClientRect().top + window.scrollY : 0
    if (Math.abs(top - margin) > 1) setMargin(top)
  })
  const virtual = useWindowVirtualizer({
    count: items.length,
    estimateSize: () => 92,
    overscan: 6,
    scrollMargin: margin,
    getItemKey: (i) => items[i].id,
  })

  if (!items.length) return <p className="mt-3 rounded-3xl border border-dashed border-line px-5 py-10 text-center text-muted">{empty}</p>

  return (
    <div ref={parent} className="mt-3 overflow-hidden rounded-3xl [&>div>div:last-child]:border-b-0 border border-line bg-surface shadow-card">
      <div className="relative" style={{ height: virtual.getTotalSize() }}>
        {virtual.getVirtualItems().map((row) => (
          <div
            key={row.key}
            data-index={row.index}
            ref={virtual.measureElement}
            className="absolute inset-x-0 top-0 border-b border-line"
            style={{ transform: `translateY(${row.start - virtual.options.scrollMargin}px)` }}
          >
            <VideoRow item={items[row.index]} running={running} downloadable={downloadable} onPlay={onPlay} />
          </div>
        ))}
      </div>
    </div>
  )
}
