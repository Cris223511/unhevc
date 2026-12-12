import { CircleAlert, FolderOpen, Play, Upload } from 'lucide-react'
import { useT, useDict } from '../i18n'

/**
 * portada de la vista principal. a la derecha, una ventana de reproductor alterna entre el aviso de códec que
 * muestra Windows y el mismo video reproduciéndose, que es justo lo que la página resuelve.
 */
export function Hero({ openFiles, openFolder }: { openFiles: () => void; openFolder: () => void }) {
  const t = useT()
  const { hero } = useDict()

  return (
    <section className="relative overflow-x-clip">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[620px]"
        style={{
          background:
            'radial-gradient(50% 60% at 12% 0%, color-mix(in oklab, var(--brand) 16%, transparent), transparent 70%), radial-gradient(38% 50% at 92% 18%, color-mix(in oklab, var(--lime) 10%, transparent), transparent 70%)',
        }}
      />
      <div aria-hidden className="dots pointer-events-none absolute inset-x-0 top-0 h-[620px] [mask-image:linear-gradient(180deg,black,transparent)]" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <span className="rise chip border border-line bg-surface text-muted">
            <span className="codec border-bad/40 text-bad">HEVC</span>
            <span aria-hidden>→</span>
            <span className="codec border-brand/40 text-brand">H.264</span>
            <span className="ml-1">{hero.badge}</span>
          </span>
          <h1 className="rise mt-6 font-display text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl" style={{ animationDelay: '120ms' }}>
            {hero.titleA} <span className="text-brand">{hero.titleB}</span>
          </h1>
          <p className="rise mt-5 max-w-xl text-lg leading-relaxed text-muted" style={{ animationDelay: '240ms' }}>
            {hero.subtitle}
          </p>

          <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: '360ms' }}>
            <button className="btn-primary h-12 px-6" onClick={openFiles}>
              <Upload size={18} /> {hero.pickFiles}
            </button>
            <button className="btn-ghost h-12 px-5" onClick={openFolder}>
              <FolderOpen size={17} /> {hero.pickFolder}
            </button>
          </div>
          <p className="rise mt-4 text-sm text-muted" style={{ animationDelay: '440ms' }}>
            {hero.dropHint}
          </p>

          <ul className="rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium" style={{ animationDelay: '520ms' }}>
            {hero.points.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="rise" style={{ animationDelay: '300ms' }}>
          <PlayerMock error={t('hero.mockError')} ok={t('hero.mockOk')} />
          <p className="mt-4 text-center text-xs text-muted">{hero.formats}</p>
        </div>
      </div>
    </section>
  )
}

/** ventana de reproductor que cambia sola entre el error de códec y el video ya reproduciéndose */
function PlayerMock({ error, ok }: { error: string; ok: string }) {
  return (
    <div className="float relative mx-auto max-w-md">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="ml-2 truncate font-mono text-xs text-muted">20251104_183022.mp4</span>
        </div>

        <div className="relative aspect-video">
          {/* el aviso que muestra Windows cuando falta la extensión de HEVC */}
          <div className="swap-out absolute inset-0 grid place-items-center bg-sunken p-6">
            <div className="flex max-w-[16rem] flex-col items-center gap-3 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-bad-soft text-bad">
                <CircleAlert size={22} />
              </span>
              <p className="text-sm font-semibold leading-snug">{error}</p>
              <span className="font-mono text-[0.7rem] text-muted">0xc00d5212</span>
            </div>
          </div>

          {/* el mismo video después de pasar por Unhevc */}
          <div className="swap-in absolute inset-0">
            <svg viewBox="0 0 320 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
              <defs>
                <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#1d5b4a" />
                  <stop offset="0.55" stopColor="#4fae7f" />
                  <stop offset="1" stopColor="#e3d38a" />
                </linearGradient>
              </defs>
              <rect width="320" height="180" fill="url(#cielo)" />
              <circle cx="236" cy="70" r="22" fill="#fff4c4" opacity="0.9" />
              <path d="M0 132 L58 92 L104 120 L162 74 L226 124 L270 100 L320 128 V180 H0 Z" fill="#0f3d31" />
              <path d="M0 150 L70 124 L140 146 L210 118 L320 150 V180 H0 Z" fill="#082a21" />
            </svg>
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/60 to-transparent px-4 pb-3 pt-8 text-white">
              <Play size={14} fill="currentColor" />
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                <div className="h-full w-2/5 rounded-full bg-white" />
              </div>
              <span className="font-mono text-[0.7rem]">0:12</span>
            </div>
            <span className="chip absolute left-3 top-3 bg-black/45 text-white backdrop-blur">{ok}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-muted">
          <span className="font-mono">1920 × 1080 · 30 fps</span>
          <span className="relative inline-grid">
            <span className="swap-out codec col-start-1 row-start-1 border-bad/40 text-bad">HEVC</span>
            <span className="swap-in codec col-start-1 row-start-1 border-brand/40 text-brand">H.264</span>
          </span>
        </div>
      </div>
    </div>
  )
}
