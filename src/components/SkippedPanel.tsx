import { useState } from 'react'
import { ChevronDown, FileX } from 'lucide-react'
import { Collapse } from './Collapse'
import { useWorkspace } from '../store/workspace'
import { formatBytes } from '../lib/format'
import { useLocale, useT } from '../i18n'

/** cuántos nombres se listan como máximo, porque una carpeta con miles de fotos no aporta nada leída entera */
const MAX_LISTED = 60

/** aviso plegable con los archivos que no eran video y no entraron en la lista */
export function SkippedPanel() {
  const t = useT()
  const locale = useLocale()
  const skipped = useWorkspace((s) => s.skipped)
  const [open, setOpen] = useState(false)
  if (!skipped.length) return null

  return (
    <div className="rise mt-5 overflow-hidden rounded-3xl border border-line bg-surface">
      <button className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="flex items-center gap-3 text-sm font-semibold">
          <FileX size={17} className="text-muted" /> {t('skipped.title', { count: skipped.length })}
        </span>
        <span className="flex items-center gap-1 text-sm font-semibold text-brand">
          {open ? t('skipped.hide') : t('skipped.show')}
          <ChevronDown size={16} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      <Collapse open={open}>
        <ul className="soft-scroll max-h-72 divide-y divide-line overflow-y-auto border-t border-line text-sm" data-lenis-prevent="">
          {skipped.slice(0, MAX_LISTED).map((s, i) => (
            <li key={i} className="flex justify-between gap-4 px-5 py-2">
              <span className="min-w-0 truncate">
                {s.folder && <span className="text-muted">{s.folder}/</span>}
                {s.name}
              </span>
              <span className="shrink-0 text-muted">{formatBytes(s.size, locale)}</span>
            </li>
          ))}
          {skipped.length > MAX_LISTED && <li className="px-5 py-2 text-muted">+{(skipped.length - MAX_LISTED).toLocaleString(locale)}</li>}
        </ul>
      </Collapse>
    </div>
  )
}
