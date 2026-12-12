import { useEffect, useRef, useState } from 'react'
import { CircleAlert, X } from 'lucide-react'
import { resultFile } from '../lib/runner'
import { codecLabel } from '../lib/media/plan'
import { formatBytes } from '../lib/format'
import { getItem } from '../store/workspace'
import { useLocale, useT } from '../i18n'

type Side = 'original' | 'converted'

/**
 * reproduce el resultado y permite pasar al original en el mismo instante, para comprobar que se ve igual.
 * si el navegador tampoco puede decodificar el original, se avisa, porque es lo mismo que le pasa a Windows.
 */
export function PreviewModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const t = useT()
  const locale = useLocale()
  const item = id ? getItem(id) : undefined
  const [urls, setUrls] = useState<{ original: string; converted: string } | null>(null)
  const [side, setSide] = useState<Side>('converted')
  const [originalFailed, setOriginalFailed] = useState(false)
  const refs = { original: useRef<HTMLVideoElement>(null), converted: useRef<HTMLVideoElement>(null) }

  useEffect(() => {
    if (!item) return
    let alive = true
    let made: string[] = []
    void resultFile(item).then((blob) => {
      if (!alive || !blob) return
      made = [URL.createObjectURL(item.file), URL.createObjectURL(blob)]
      setUrls({ original: made[0], converted: made[1] })
    })
    setSide('converted')
    setOriginalFailed(false)
    return () => {
      alive = false
      made.forEach((u) => URL.revokeObjectURL(u))
      setUrls(null)
    }
  }, [id])

  useEffect(() => {
    if (!id) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [id, onClose])

  /** cambia de video en el mismo segundo y con el mismo estado de reproducción */
  const show = (next: Side) => {
    if (next === side) return
    const from = refs[side].current
    const to = refs[next].current
    if (from && to) {
      to.currentTime = from.currentTime
      if (!from.paused) {
        from.pause()
        void to.play().catch(() => {})
      }
    }
    setSide(next)
  }

  const open = Boolean(item)
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center p-4"
      aria-hidden={!open}
      style={{ visibility: open ? 'visible' : 'hidden', transition: open ? 'none' : 'visibility 0s linear 0.45s' }}
    >
      <div className={`veil absolute inset-0 ${open ? 'on' : ''}`} onClick={onClose} />
      {item && (
        <div role="dialog" aria-label={t('preview.title')} className="rise relative w-full max-w-4xl overflow-hidden rounded-3xl border border-line bg-surface shadow-lift">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
            <p className="min-w-0 truncate font-semibold">{item.out?.name ?? item.file.name}</p>
            <button className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted hover:bg-sunken" onClick={onClose} aria-label={t('preview.close')}>
              <X size={20} />
            </button>
          </div>

          <div className="relative aspect-video bg-black">
            {urls &&
              (['original', 'converted'] as Side[]).map((s) => (
                <video
                  key={s}
                  ref={refs[s]}
                  src={urls[s]}
                  controls={side === s}
                  playsInline
                  autoPlay={s === 'converted'}
                  onError={s === 'original' ? () => setOriginalFailed(true) : undefined}
                  className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ${side === s ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                />
              ))}
            {side === 'original' && originalFailed && (
              <div className="absolute inset-0 grid place-items-center bg-sunken p-6 text-center">
                <div className="flex max-w-sm flex-col items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-bad-soft text-bad">
                    <CircleAlert size={22} />
                  </span>
                  <p className="text-sm">{t('preview.noOriginal')}</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="inline-flex rounded-xl bg-sunken p-1 text-sm font-semibold">
              {(['original', 'converted'] as Side[]).map((s) => (
                <button
                  key={s}
                  onClick={() => show(s)}
                  aria-pressed={side === s}
                  className={`rounded-lg px-3.5 py-1.5 transition-colors ${side === s ? 'bg-raised text-brand shadow-sm' : 'text-muted hover:text-ink'}`}
                >
                  {t(`preview.${s}`)}
                </button>
              ))}
            </div>
            <p className="font-mono text-xs text-muted">
              {side === 'original'
                ? `${codecLabel(item.info?.videoCodec ?? null)} · ${formatBytes(item.file.size, locale)}`
                : `H.264 · ${formatBytes(item.out?.size ?? 0, locale)}`}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
