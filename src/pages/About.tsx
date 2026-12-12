import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Code2, Cpu, EyeOff, FileSearch, Lock, RefreshCw, ShieldCheck, UserX } from 'lucide-react'
import { Stats } from '../components/about/Stats'
import { Faq } from '../components/about/Faq'
import { Marked } from '../components/about/Marked'
import { Reveal } from '../components/about/Reveal'
import { REPO_URL } from '../config/site'
import { useDict } from '../i18n'

const h2 = 'font-display text-3xl font-extrabold sm:text-4xl'
const SECURITY_ICONS = [EyeOff, UserX, Lock, FileSearch]

/** texto con partes en negrita marcadas con dos asteriscos */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, i) => (
        <Fragment key={i}>{i % 2 ? <strong className="font-semibold text-ink">{part}</strong> : part}</Fragment>
      ))}
    </>
  )
}

export default function About() {
  const { pages } = useDict()
  const a = pages.about

  return (
    <article className="overflow-x-clip">
      <header className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
          style={{
            background:
              'radial-gradient(55% 70% at 15% 0%, color-mix(in oklab, var(--brand) 15%, transparent), transparent 70%), radial-gradient(40% 55% at 95% 25%, color-mix(in oklab, var(--lime) 9%, transparent), transparent 70%)',
          }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <h1 className="rise font-display text-5xl font-extrabold leading-[1.02] sm:text-6xl">
              <Marked text={a.title} underline={false} />
            </h1>
            <p className="rise mt-5 max-w-md text-lg leading-relaxed text-muted" style={{ animationDelay: '140ms' }}>
              {a.lead}
            </p>
            <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: '280ms' }}>
              <Link to="/" className="btn-primary h-12 px-6">
                {a.cta} <ArrowRight size={18} />
              </Link>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="btn-ghost h-12 px-5">
                <Code2 size={17} /> GitHub
              </a>
            </div>
          </div>
          <div className="rise" style={{ animationDelay: '380ms' }}>
            <Envelope />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
        <Reveal>
          <Stats />
        </Reveal>
      </div>

      <div className="mx-auto max-w-6xl space-y-28 px-4 pb-8 pt-20 sm:px-6">
        <section id="por-que" className="scroll-mt-24 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <h2 className={h2}>
              <Marked text={a.why.title} />
            </h2>
          </Reveal>
          <Reveal delay={120} className="space-y-5 text-lg leading-relaxed text-muted">
            {a.why.paragraphs.map((p) => (
              <p key={p}>
                <Rich text={p} />
              </p>
            ))}
          </Reveal>
        </section>

        <section id="pasos" className="scroll-mt-24">
          <Reveal>
            <h2 className={h2}>
              <Marked text={a.how.title} />
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {a.how.steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 120}>
                <div className="h-full rounded-3xl border border-line bg-surface p-6 shadow-card">
                  <span className="font-mono text-sm font-semibold text-brand">0{i + 1}</span>
                  <p className="mt-3 font-display text-xl font-bold">{s.title}</p>
                  <p className="mt-2 text-muted">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="que-cambia" className="scroll-mt-24">
          <Reveal>
            <h2 className={h2}>
              <Marked text={a.keeps.title} />
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <Reveal>
              <ListCard title={a.keeps.keepTitle} items={a.keeps.keep} tone="good" />
            </Reveal>
            <Reveal delay={120}>
              <ListCard title={a.keeps.changeTitle} items={a.keeps.change} tone="brand" />
            </Reveal>
          </div>
        </section>

        <section id="motores" className="scroll-mt-24">
          <Reveal>
            <h2 className={h2}>
              <Marked text={a.engines.title} />
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {[
              { e: a.engines.fast, Icon: Cpu },
              { e: a.engines.fallback, Icon: RefreshCw },
            ].map(({ e, Icon }, i) => (
              <Reveal key={e.name} delay={i * 120}>
                <div className="h-full rounded-3xl border border-line bg-surface p-6 shadow-card">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft text-brand">
                    <Icon size={20} />
                  </span>
                  <p className="mt-4 font-display text-xl font-bold">{e.name}</p>
                  <p className="mt-2 leading-relaxed text-muted">{e.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="formatos" className="scroll-mt-24">
          <Reveal>
            <h2 className={h2}>
              <Marked text={a.formats.title} />
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {a.formats.items.map((f, i) => (
              <Reveal key={f.name} delay={i * 90} className="bg-surface p-6">
                <p className="font-mono text-sm font-semibold text-brand">{f.name}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="seguridad" className="scroll-mt-24">
          <Reveal>
            <h2 className={h2}>
              <Marked text={a.security.title} />
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {a.security.items.map((s, i) => {
              const Icon = SECURITY_ICONS[i] ?? ShieldCheck
              return (
                <Reveal key={s.title} delay={i * 90}>
                  <div className="h-full rounded-3xl border border-line bg-surface p-6 shadow-card">
                    <Icon size={20} className="text-brand" />
                    <p className="mt-4 font-display text-lg font-bold">{s.title}</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </section>

        <section id="faq" className="scroll-mt-24">
          <Reveal>
            <h2 className={h2}>
              <Marked text={a.faq.title} />
            </h2>
          </Reveal>
          <Reveal className="mt-10" delay={120}>
            <Faq />
          </Reveal>
        </section>
      </div>
    </article>
  )
}

function ListCard({ title, items, tone }: { title: string; items: string[]; tone: 'good' | 'brand' }) {
  return (
    <div className="h-full rounded-3xl border border-line bg-surface p-6 shadow-card">
      <p className={`text-xs font-bold uppercase tracking-[0.08em] ${tone === 'good' ? 'text-good' : 'text-brand'}`}>{title}</p>
      <ul className="mt-4 space-y-3">
        {items.map((it) => (
          <li key={it} className="flex gap-3 leading-relaxed">
            {tone === 'good' ? <Check size={17} className="mt-1 shrink-0 text-good" /> : <ArrowRight size={17} className="mt-1 shrink-0 text-brand" />}
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** el archivo como un envase con dos pistas, antes y después de pasar por Unhevc */
function Envelope() {
  const { pages } = useDict()
  const w = pages.about.why
  const box = (after: boolean) => (
    <div className="rounded-3xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-muted">{after ? w.after : w.before}</p>
        <span className="font-mono text-xs text-muted">{w.box}</span>
      </div>
      <div className="mt-4 space-y-2.5">
        <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${after ? 'border-good/30 bg-good-soft' : 'border-bad/30 bg-bad-soft'}`}>
          <span>
            <span className="block text-sm font-semibold">{w.image}</span>
            <span className={`block text-xs font-semibold ${after ? 'text-good' : 'text-bad'}`}>{after ? w.plays : w.missing}</span>
          </span>
          <span className={`codec ${after ? 'border-good/40 text-good' : 'border-bad/40 text-bad'}`}>{after ? 'H.264' : 'HEVC'}</span>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-line bg-sunken px-4 py-3">
          <span className="text-sm font-semibold">{w.sound}</span>
          <span className="codec border-line text-muted">AAC</span>
        </div>
      </div>
    </div>
  )
  return (
    <div className="float grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
      {box(false)}
      <span className="mx-auto grid h-10 w-10 rotate-90 place-items-center rounded-full bg-brand text-brand-ink shadow-lift sm:rotate-0">
        <ArrowRight size={18} />
      </span>
      {box(true)}
    </div>
  )
}
