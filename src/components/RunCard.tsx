import { useEffect, useState } from 'react'
import { Check, CircleAlert, Download, FileVideo, FolderOpen, Gauge, HardDrive, Loader2, Square, Timer, X } from 'lucide-react'
import { cancelConversion, chooseFolder, downloadAll, startConversion } from '../lib/runner'
import { canPickFolder } from '../lib/output'
import { codecLabel } from '../lib/media/plan'
import { formatBytes, formatSpan } from '../lib/format'
import { useSettings } from '../store/settings'
import { useWorkspace } from '../store/workspace'
import { useLocale, useT } from '../i18n'

/**
 * la tarjeta principal del área de trabajo. antes de empezar muestra el destino y el botón de convertir,
 * durante la tanda es el cargador con el video en curso, la velocidad y el tiempo restante, y al final
 * deja un resumen con lo que se hizo.
 */
export function RunCard({ pending, compatibleOnly }: { pending: number; compatibleOnly: boolean }) {
  const run = useWorkspace((s) => s.run)
  const running = useWorkspace((s) => s.running)
  if (running && run) return <Loader />
  if (run?.finishedAt) return <Summary />
  return <Ready pending={pending} compatibleOnly={compatibleOnly} />
}

/* ---------- antes de empezar ---------- */

function Ready({ pending, compatibleOnly }: { pending: number; compatibleOnly: boolean }) {
  const t = useT()
  const save = useSettings((s) => s.settings.save)
  const dest = useWorkspace((s) => s.dest)
  const destName = useWorkspace((s) => s.destName)
  const toFolder = save === 'folder' && canPickFolder

  if (compatibleOnly)
    return (
      <div className="rise flex items-center gap-3 rounded-3xl border border-good/30 bg-good-soft px-5 py-4 text-sm font-medium text-good">
        <Check size={18} className="shrink-0" /> {t('work.onlyCompatible')}
      </div>
    )

  return (
    <div className="rise flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
          {toFolder ? <FolderOpen size={20} /> : <Download size={20} />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-muted">{t('work.folder')}</p>
          <p className="truncate font-semibold">
            {toFolder ? (dest?.kind === 'folder' ? destName : t('work.folderNone')) : t('work.browser')}
          </p>
        </div>
        {toFolder && dest?.kind === 'folder' && (
          <button className="ml-1 shrink-0 text-sm font-semibold text-brand hover:underline" onClick={() => void chooseFolder()}>
            {t('work.changeFolder')}
          </button>
        )}
      </div>
      <button className="btn-primary h-12 shrink-0 px-6" disabled={!pending} onClick={() => void startConversion()}>
        {pending ? t('work.convert', { count: pending }) : t('work.nothing')}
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
    <div className="rise relative overflow-hidden rounded-3xl border border-brand/30 bg-surface shadow-lift">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(60% 120% at 0% 0%, color-mix(in oklab, var(--brand) 12%, transparent), transparent 70%)' }} />
      <div className="relative grid gap-5 p-5 sm:grid-cols-[auto_1fr] sm:p-6">
        <div className="scan relative aspect-video w-full overflow-hidden rounded-2xl bg-sunken sm:w-56">
          {current?.thumb ? (
            <img key={current.id} src={current.thumb} alt="" className="fade-in h-full w-full object-cover" />
          ) : (
            <span className="grid h-full w-full place-items-center text-muted/50">
              <FileVideo size={30} />
            </span>
          )}
          {current?.info && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[0.68rem] text-white backdrop-blur">
              {codecLabel(current.info.videoCodec)} <span aria-hidden>→</span> H.264
            </span>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-brand">
                <span className="relative grid h-2 w-2 place-items-center">
                  <span className="pulse-ring absolute h-2 w-2 rounded-full bg-brand" />
                  <span className="h-2 w-2 rounded-full bg-brand" />
                </span>
                {t('loader.converting')} · {t('loader.progress', { done: position, total: run.total })}
              </p>
              <p className="mt-1 truncate font-display text-xl font-bold" title={current?.file.name}>
                {current?.file.name ?? '…'}
              </p>
              {current?.plan && (
                <p className="text-xs text-muted">{(current.engine ?? current.plan.engine) === 'fast' ? t('loader.engineFast') : t('loader.engineFfmpeg')}</p>
              )}
            </div>
            <button className="btn-ghost h-10 shrink-0 px-3.5" onClick={cancelConversion}>
              <Square size={13} fill="currentColor" /> {t('work.cancel')}
            </button>
          </div>

          {/* barra del video en curso, fina, y debajo la de toda la tanda */}
          <div className="mt-4">
            <div className="mb-1 flex justify-between font-mono text-xs text-muted">
              <span>{current ? `${Math.floor(current.progress * 100)}%` : ''}</span>
              <span className="text-ink">{Math.floor(overall * 100)}%</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-brand/60 transition-[width] duration-200" style={{ width: `${(current?.progress ?? 0) * 100}%` }} />
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line">
              <div
                className="relative h-full rounded-full transition-[width] duration-300"
                style={{ width: `${Math.max(1.5, overall * 100)}%`, backgroundImage: 'linear-gradient(90deg, #19b47a, #2ed49a 60%, #9fe86a)' }}
              >
                <div className="sheen absolute inset-0 rounded-full" />
              </div>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <Stat icon={<Gauge size={15} />} label={t('loader.speed')} value={speed ? t('loader.speedValue', { x: speed.toLocaleString(locale, { maximumFractionDigits: 1 }) }) : t('loader.calculating')} />
            <Stat icon={<Timer size={15} />} label={t('loader.remaining')} value={remaining !== null ? formatSpan(remaining, locale) : t('loader.calculating')} />
            <Stat icon={<HardDrive size={15} />} label={t('loader.written')} value={formatBytes(run.written, locale)} />
          </dl>
        </div>
      </div>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-sunken px-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-xs text-muted">
        {icon}
        <span className="truncate">{label}</span>
      </dt>
      <dd className="mt-0.5 truncate font-semibold">{value}</dd>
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

  return (
    <div className="rise rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="flex items-start gap-4">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${run.done ? 'bg-good-soft text-good' : 'bg-sunken text-muted'}`}>
          {run.done ? <Check size={22} /> : <X size={22} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-bold">{canceled ? t('loader.canceled') : t('loader.finished')}</p>
          {run.done > 0 && <p className="mt-0.5 text-muted">{t('loader.summary', { count: run.done, time })}</p>}
          {run.failed > 0 && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-bad">
              <CircleAlert size={15} /> {t('loader.failedSummary', { count: run.failed })}
            </p>
          )}
          {run.done > 0 && <p className="mt-1 text-sm text-muted">{dest?.kind === 'folder' ? t('loader.savedFolder', { name: destName }) : t('loader.savedBrowser')}</p>}
        </div>
        <button className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted hover:bg-sunken" onClick={() => setRun(null)} aria-label={t('loader.dismiss')} data-tip={t('loader.dismiss')}>
          <X size={18} />
        </button>
      </div>
      {downloadable && (
        <div className="mt-5 flex flex-wrap gap-3 sm:pl-15">
          <button className="btn-primary h-11 px-5" disabled={zip !== null} onClick={() => void all()}>
            {zip !== null ? <Loader2 size={17} className="spin" /> : <Download size={17} />}
            {zip !== null ? t('work.zipping', { pct: `${Math.round(zip * 100)}%` }) : doneCount > 1 ? t('work.downloadAll') : t('work.downloadOne')}
          </button>
        </div>
      )}
    </div>
  )
}
