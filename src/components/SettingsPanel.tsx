import { useEffect } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { useSettings, type Settings } from '../store/settings'
import { canPickFolder } from '../lib/output'
import type { QualityLevel } from '../lib/media/types'
import { useDict, useT } from '../i18n'

const LEVELS: QualityLevel[] = ['same', 'light', 'max']
const SAVES: Settings['save'][] = ['folder', 'download']

/** panel lateral con la calidad y el destino de los videos */
export function SettingsPanel({ open, onClose, locked }: { open: boolean; onClose: () => void; locked: boolean }) {
  const t = useT()
  const dict = useDict()
  const { settings, patch, reset } = useSettings()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div
      className="fixed inset-0 z-40"
      aria-hidden={!open}
      // al cerrar se espera a que termine el deslizamiento antes de ocultarlo del todo
      style={{ visibility: open ? 'visible' : 'hidden', transition: open ? 'none' : 'visibility 0s linear 0.45s' }}
    >
      <div className={`veil absolute inset-0 ${open ? 'on' : ''}`} onClick={onClose} />
      <div
        role="dialog"
        aria-label={t('settings.title')}
        data-lenis-prevent=""
        className={`soft-scroll absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto border-l border-line bg-surface p-6 shadow-lift transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-2xl font-bold">{t('settings.title')}</h2>
          <button className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted hover:bg-sunken" onClick={onClose} aria-label={t('settings.close')}>
            <X size={20} />
          </button>
        </div>

        {/* durante una tanda los ajustes quedan a la vista pero no se pueden cambiar, porque afectan al video en curso */}
        <fieldset disabled={locked} className="disabled:opacity-60">
          <Section title={t('settings.qualityTitle')}>
            <div className="grid gap-2">
              {LEVELS.map((q) => (
                <Option key={q} on={settings.quality === q} onClick={() => patch({ quality: q })} name={dict.settings.quality[q].name} text={dict.settings.quality[q].text} />
              ))}
            </div>
          </Section>

          <Section title={t('settings.saveTitle')}>
            <div className="grid gap-2">
              {SAVES.map((s) => (
                <Option
                  key={s}
                  on={settings.save === s}
                  disabled={s === 'folder' && !canPickFolder}
                  onClick={() => patch({ save: s })}
                  name={dict.settings.save[s].name}
                  text={dict.settings.save[s].text}
                />
              ))}
            </div>
            {!canPickFolder && <p className="mt-3 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">{t('settings.folderUnsupported')}</p>}
            <p className="mt-3 text-xs leading-relaxed text-muted">{t('settings.nameRule')}</p>
          </Section>

          <button className="btn-ghost mt-8 h-11 w-full" onClick={reset}>
            <RotateCcw size={15} /> {t('settings.reset')}
          </button>
        </fieldset>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-muted">{title}</h3>
      {children}
    </section>
  )
}

function Option({ on, onClick, name, text, disabled }: { on: boolean; onClick: () => void; name: string; text: string; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      disabled={disabled}
      className={`rounded-2xl border p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        on ? 'border-brand bg-brand-soft' : 'border-line hover:bg-sunken'
      }`}
    >
      <p className={`text-[0.95rem] font-semibold ${on ? 'text-brand' : ''}`}>{name}</p>
      <p className="mt-0.5 text-sm text-muted">{text}</p>
    </button>
  )
}
