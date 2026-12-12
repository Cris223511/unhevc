import { memo, useEffect } from 'react'
import { Check, CircleAlert, Download, FileVideo, Info, Loader2, Play, RotateCcw, X } from 'lucide-react'
import { downloadItem, requestThumb, retry } from '../lib/runner'
import { codecLabel, containerLabel, estimateSize } from '../lib/media/plan'
import { formatBytes, formatClock, formatSpan } from '../lib/format'
import { useWorkspace, type Item } from '../store/workspace'
import { useLocale, useT } from '../i18n'

interface Props {
  item: Item
  /** hay una tanda en marcha, así que lo que espera se muestra como en cola y no se puede quitar */
  running: boolean
  /** los resultados se pueden bajar desde la página, porque no se escribieron en una carpeta del equipo */
  downloadable: boolean
  onPlay: (id: string) => void
}

/** una fila de la lista con la miniatura, los datos técnicos del video y su estado */
export const VideoRow = memo(function VideoRow({ item, running, downloadable, onPlay }: Props) {
  const t = useT()
  const locale = useLocale()
  const remove = useWorkspace((s) => s.remove)
  const { id, file, folder, status, info, plan, thumb } = item

  // la miniatura se pide cuando la fila entra en pantalla y ya se sabe que el video se puede decodificar
  useEffect(() => {
    if (info) requestThumb(id)
  }, [id, info, running])

  const working = status === 'working'
  const notes = status === 'done' ? noteTexts(item, t) : []

  return (
    <div className={`group flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:flex-nowrap sm:px-5 ${working ? 'bg-brand-soft/50' : ''}`}>
      <div className={`relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-sunken sm:w-28 ${working ? 'scan' : ''}`}>
        {thumb ? (
          <img src={thumb} alt="" className="fade-in h-full w-full object-cover" />
        ) : (
          <span className="grid h-full w-full place-items-center text-muted/60">
            <FileVideo size={22} />
          </span>
        )}
        {info && info.duration > 0 && (
          <span className="absolute bottom-1 right-1 rounded bg-black/65 px-1 font-mono text-[0.62rem] text-white">{formatClock(info.duration)}</span>
        )}
      </div>

      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate font-semibold" title={file.name}>
          {file.name}
        </p>
        {folder && <p className="truncate text-xs text-muted">{folder}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
          {info && <CodecChips item={item} />}
          {info && info.width > 0 && (
            <span className="font-mono">
              {info.width}×{info.height}
            </span>
          )}
          {info && info.fps > 0 && <span className="font-mono">{Math.round(info.fps)} fps</span>}
          {info?.hdr && <span className="codec border-warn/40 text-warn">HDR</span>}
          <span>{formatBytes(file.size, locale)}</span>
        </div>
      </div>

      <div className="flex w-full items-center gap-3 sm:w-60 sm:shrink-0">
        <div className="min-w-0 flex-1">
          {renderStatus()}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {notes.length > 0 && (
            <span className="grid h-8 w-8 place-items-center rounded-lg text-muted" data-tip={notes.join(' ')}>
              <Info size={16} />
            </span>
          )}
          {status === 'done' && (
            <IconButton label={t('row.play')} onClick={() => onPlay(id)}>
              <Play size={16} />
            </IconButton>
          )}
          {status === 'done' && downloadable && (
            <IconButton label={t('row.download')} onClick={() => void downloadItem(item)}>
              <Download size={16} />
            </IconButton>
          )}
          {status === 'error' && info && !running && (
            <IconButton label={t('row.retry')} onClick={() => retry(id)}>
              <RotateCcw size={16} />
            </IconButton>
          )}
          {!working && !(running && status === 'ready') && (
            <IconButton label={t('row.remove')} onClick={() => remove(id)} quiet>
              <X size={16} />
            </IconButton>
          )}
        </div>
      </div>
    </div>
  )

  /** estado de la fila, que cambia de forma según la etapa en que está el video */
  function renderStatus() {
    switch (item.status) {
      case 'probing':
        return (
          <span className="flex items-center gap-2 text-sm text-muted">
            <Loader2 size={15} className="spin" /> {t('status.probing')}
          </span>
        )
      case 'ready':
      case 'canceled': {
        const label = running && item.status === 'ready' ? t('status.queued') : t(`status.${item.status}`)
        return (
          <div className="text-sm">
            <p className="font-semibold">{label}</p>
            {info && plan && <p className="text-xs text-muted">{t('row.estimate', { size: formatBytes(estimateSize(info, plan, file.size), locale) })}</p>}
          </div>
        )
      }
      case 'compatible':
        return (
          <span className="chip bg-good-soft text-good" data-tip={t('row.compatibleTip')}>
            <Check size={13} /> {t('status.compatible')}
          </span>
        )
      case 'working':
        return (
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span className="text-brand">{t('status.working')}</span>
              <span className="font-mono">{Math.floor(item.progress * 100)}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div className="relative h-full rounded-full bg-brand transition-[width] duration-200" style={{ width: `${Math.max(2, item.progress * 100)}%` }}>
                <div className="sheen absolute inset-0 rounded-full" />
              </div>
            </div>
          </div>
        )
      case 'done':
        return (
          <div className="text-sm" data-tip={item.out ? t('row.savedAs', { name: item.out.name }) : undefined}>
            <p className="flex items-center gap-1.5 font-semibold text-good">
              <Check size={15} /> {t('status.done')}
            </p>
            {item.out && (
              <p className="text-xs text-muted">
                {formatBytes(item.out.size, locale)} · {t('row.took', { time: formatSpan(item.out.ms / 1000, locale) })}
              </p>
            )}
          </div>
        )
      case 'error':
        return (
          <div className="text-sm" data-tip={t(`errors.${item.error ?? 'failed'}`)}>
            <p className="flex items-center gap-1.5 font-semibold text-bad">
              <CircleAlert size={15} /> {t('status.error')}
            </p>
            <p className="truncate text-xs text-muted">{t(`errors.${item.error ?? 'failed'}`)}</p>
          </div>
        )
    }
  }
})

/** el códec de origen y el de destino, o uno solo cuando el video ya es compatible */
function CodecChips({ item }: { item: Item }) {
  const { info, plan, status } = item
  if (!info) return null
  const from = codecLabel(info.videoCodec)
  if (!plan || plan.action === 'none') return <span className="codec border-good/40 text-good">{from}</span>
  if (plan.action === 'remux')
    return (
      <span className="flex items-center gap-1">
        <span className="codec border-line text-muted">
          {from} · {containerLabel(info.container)}
        </span>
        <span aria-hidden>→</span>
        <span className="codec border-brand/40 text-brand">MP4</span>
      </span>
    )
  return (
    <span className="flex items-center gap-1">
      <span className={`codec ${status === 'done' ? 'border-line text-muted line-through' : 'border-bad/40 text-bad'}`}>{from}</span>
      <span aria-hidden>→</span>
      <span className="codec border-brand/40 text-brand">H.264</span>
    </span>
  )
}

function noteTexts(item: Item, t: (k: string, v?: Record<string, string | number>) => string): string[] {
  const notes = [...(item.plan?.notes ?? [])]
  if (item.engine === 'ffmpeg' && item.plan?.action === 'transcode') notes.push('fallback')
  return [...new Set(notes)].map((n) => {
    const s = item.plan?.scaleTo
    return t(`notes.${n}`, s ? { size: `${s.width}×${s.height}` } : undefined)
  })
}

function IconButton({ label, onClick, children, quiet }: { label: string; onClick: () => void; children: React.ReactNode; quiet?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      data-tip={label}
      className={`grid h-8 w-8 place-items-center rounded-lg transition-colors hover:bg-sunken hover:text-ink ${quiet ? 'text-muted/70' : 'text-muted'}`}
    >
      {children}
    </button>
  )
}
