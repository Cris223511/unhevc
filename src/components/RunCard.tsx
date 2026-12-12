import { useEffect, useState } from 'react'
import { Check, CircleAlert, Download, FileVideo, FolderOpen, Loader2, Square, X } from 'lucide-react'
import { cancelConversion, chooseFolder, downloadAll, downloadEach, startConversion } from '../lib/runner'
import { canPickFolder } from '../lib/output'
import { codecLabel } from '../lib/media/plan'
import { formatBytes, formatSpan } from '../lib/format'
import { useSettings } from '../store/settings'
import { useWorkspace } from '../store/workspace'
import { useLocale, useT } from '../i18n'

/**
 * la tarjeta principal del área de trabajo. antes de empezar muestra cuántos videos se van a convertir y el
 * botón para hacerlo, durante la tanda es el cargador con el video en curso, y al final deja el resumen con
 * los botones de descarga.
 */
export function RunCard({ pending, pendingBytes, compatibleOnly }: { pending: number; pendingBytes: number; compatibleOnly: boolean }) {
  const run = useWorkspace((s) => s.run)
  const running = useWorkspace((s) => s.running)
  if (running && run) return <Loader />
  if (run?.finishedAt) return <Summary />
  return <Ready pending={pending} pendingBytes={pendingBytes} compatibleOnly={compatibleOnly} />
}

/* ---------- antes de empezar ---------- */

function Ready({ pending, pendingBytes, compatibleOnly }: { pending: number; pendingBytes: number; compatibleOnly: boolean }) {
  const t = useT()
  const locale = useLocale()
  const save = useSettings((s) => s.settings.save)
  const dest = useWorkspace((s) => s.dest)
  const destName = useWorkspace((s) => s.destName)
  const toFolder = save === 'folder' && canPickFolder

  if (compatibleOnly)
    return (
      <div className="rise flex items-center gap-3 rounded-2xl border border-good/25 bg-good-soft px-5 py-4 text-[0.95rem] font-medium text-good">
        <Check size={18} className="shrink-0" /> {t('work.onlyCompatible')}
      </div>
    )

  return (
    <div className="rise flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-lg font-semibold">{pending ? t('work.readyTitle', { count: pending, n: pending.toLocaleString(locale) }) : t('work.nothing')}</p>
        {pending > 0 && (
          <p className="mt-0.5 text-sm text-muted">
            {toFolder ? (
              <>
                {dest?.kind === 'folder' ? t('work.toFolder', { name: destName }) : t('work.folderAsk')}
                {dest?.kind === 'folder' && (
                  <button className="ml-2 font-semibold text-brand hover:underline" onClick={() => void chooseFolder()}>
                    {t('work.changeFolder')}
                  </button>
                )}
              </>
            ) : (
              t('work.readyText', { size: formatBytes(pendingBytes, locale) })
            )}
          </p>
        )}
      </div>
      <button className="btn-primary h-12 shrink-0 px-6 text-[0.95rem]" disabled={!pending} onClick={() => void startConversion()}>
        {toFolder && <FolderOpen size={17} />}
        {pending ? t('work.convert', { count: pending }) : t('work.convertNone')}
      </button>
    </div>
  )
}

/* ---------- durante la tanda ---------- */

function Loader() {
  const t = useT()
  const locale = useLocale()
  const run = useWorkspace((s) => s.run)!
  // la fila en curso se lee del almacén para que la tarjeta se mueva al ritmo de su progreso
  const current = useWorkspace((s) => (s.run?.currentId ? s.items[s.index.get(s.run.currentId) ?? -1] : undefined))
  const now = useNow(500)

  const processed = run.doneSeconds + (current?.seconds ?? 0)
  const elapsed = (now - run.startedAt) / 1000
  const speed = elapsed > 1.5 && processed > 0 ? processed / elapsed : 0
  const overall = run.totalSeconds > 0 ? Math.min(1, processed / run.totalSeconds) : run.done / Math.max(1, run.total)
  const remaining = speed > 0 ? (run.totalSeconds - processed) / speed : null
  const position = Math.min(run.total, run.done + run.failed + 1)

  return (
    <div className="rise overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="grid gap-5 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-6">
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-sunken sm:w-52">
          {current?.thumb ? (
            <img key={current.id} src={current.thumb} alt="" className="fade-in h-full w-full object-cover" />
          ) : (
            <span className="grid h-full w-full place-items-center text-muted/50">
              <FileVideo size={28} />
            </span>
          )}
          {current?.info && (
            <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 font-mono text-[0.68rem] text-white">
              {codecLabel(current.info.videoCodec)} → H.264
            </span>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-medium text-muted">
                <Loader2 size={15} className="spin text-brand" />
                {t('loader.progress', { done: position, total: run.total })}
              </p>
              <p className="mt-1 truncate text-xl font-semibold" title={current?.file.name}>
                {current?.file.name ?? '…'}
              </p>
            </div>
            <button className="btn-ghost h-10 shrink-0 px-3.5" onClick={cancelConversion}>
              <Square size={12} fill="currentColor" /> {t('work.cancel')}
            </button>
          </div>

          {/* barra de toda la tanda, con el porcentaje del video en curso debajo */}
          <div className="mt-5">
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-sm text-muted">{t('loader.overall')}</span>
              <span className="text-2xl font-semibold tabular-nums">{Math.floor(overall * 100)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-sunken">
              <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${Math.max(1, overall * 100)}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted tabular-nums">{t('loader.currentFile', { pct: current ? Math.floor(current.progress * 100) : 0 })}</p>
          </div>

          <dl className="mt-4 grid grid-cols-3 divide-x divide-line border-t border-line pt-3 text-sm">
            <Stat label={t('loader.speed')} value={speed ? t('loader.speedValue', { x: speed.toLocaleString(locale, { maximumFractionDigits: 1 }) }) : t('loader.calculating')} />
            <Stat label={t('loader.remaining')} value={remaining !== null ? formatSpan(remaining, locale) : t('loader.calculating')} />
            <Stat label={t('loader.written')} value={formatBytes(run.written, locale)} />
          </dl>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 px-3 first:pl-0">
      <dt className="truncate text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 truncate font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

/** fuerza un nuevo dibujo cada cierto tiempo, para que el tiempo transcurrido avance aunque no llegue progreso */
function useNow(ms: number) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), ms)
    return () => window.clearInterval(id)
  }, [ms])
  return now
}

/* ---------- al terminar ---------- */

function Summary() {
  const t = useT()
  const locale = useLocale()
  const run = useWorkspace((s) => s.run)!
  const dest = useWorkspace((s) => s.dest)
  const destName = useWorkspace((s) => s.destName)
  const setRun = useWorkspace((s) => s.setRun)
  const doneCount = useWorkspace((s) => s.items.filter((i) => i.status === 'done').length)
  const [zip, setZip] = useState<number | null>(null)
  const [each, setEach] = useState(false)

  const time = formatSpan(((run.finishedAt ?? run.startedAt) - run.startedAt) / 1000, locale)
  const canceled = run.done + run.failed < run.total
  const downloadable = dest?.kind !== 'folder' && doneCount > 0

  const all = async () => {
    setZip(0)
    try {
      await downloadAll((f) => setZip(f))
    } finally {
      setZip(null)
    }
  }
  const oneByOne = async () => {
    setEach(true)
    try {
      await downloadEach()
    } finally {
      setEach(false)
    }
  }

  return (
    <div className="rise rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${run.done ? 'bg-good-soft text-good' : 'bg-sunken text-muted'}`}>
          {run.done ? <Check size={22} /> : <X size={22} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-semibold">{canceled ? t('loader.canceled') : t('loader.finished')}</p>
          {run.done > 0 && <p className="mt-0.5 text-muted">{t('loader.summary', { count: run.done, time })}</p>}
          {run.failed > 0 && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-bad">
              <CircleAlert size={15} /> {t('loader.failedSummary', { count: run.failed })}
            </p>
          )}
          {run.done > 0 && dest?.kind === 'folder' && <p className="mt-1 text-sm text-muted">{t('loader.savedFolder', { name: destName })}</p>}
        </div>
        <button className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken" onClick={() => setRun(null)} aria-label={t('loader.dismiss')} data-tip={t('loader.dismiss')}>
          <X size={18} />
        </button>
      </div>
      {downloadable && (
        <div className="mt-5 flex flex-wrap gap-3 sm:pl-15">
          <button className="btn-primary h-12 px-6 text-[0.95rem]" disabled={zip !== null || each} onClick={() => void all()}>
            {zip !== null ? <Loader2 size={17} className="spin" /> : <Download size={17} />}
            {zip !== null ? t('work.zipping', { pct: `${Math.round(zip * 100)}%` }) : doneCount > 1 ? t('work.downloadAll') : t('work.downloadOne')}
          </button>
          {doneCount > 1 && (
            <button className="btn-ghost h-12 px-5" disabled={zip !== null || each} onClick={() => void oneByOne()}>
              {each ? <Loader2 size={16} className="spin" /> : <Download size={16} />} {t('work.downloadEach')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
