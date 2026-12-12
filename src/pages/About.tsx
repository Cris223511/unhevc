import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Code2 } from 'lucide-react'
import { Stats } from '../components/about/Stats'
import { Faq } from '../components/about/Faq'
import { REPO_URL } from '../config/site'
import { useDict } from '../i18n'

const h2 = 'text-[1.75rem] font-semibold leading-tight sm:text-[2.2rem]'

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

/** título de sección con el párrafo que lo acompaña, alineados a la izquierda */
function Head({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className={h2}>{title}</h2>
      {lead && <p className="mt-3 leading-relaxed text-muted">{lead}</p>}
    </div>
  )
}

export default function About() {
  const { pages } = useDict()
  const a = pages.about

  return (
    <article>
      <header className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h1 className="rise text-[2.3rem] font-semibold leading-[1.05] sm:text-[3.2rem]">{a.title}</h1>
          <p className="rise mt-4 max-w-lg text-[1.05rem] leading-relaxed text-muted sm:text-lg" style={{ animationDelay: '80ms' }}>
            {a.lead}
          </p>
          <div className="rise mt-7 flex flex-wrap gap-3" style={{ animationDelay: '160ms' }}>
            <Link to="/" className="btn-primary h-12 px-6">
              {a.cta} <ArrowRight size={18} />
            </Link>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="btn-ghost h-12 px-5">
              <Code2 size={17} /> {a.repo}
            </a>
          </div>
        </div>
        <div className="rise" style={{ animationDelay: '220ms' }}>
          <Envelope />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Stats />
      </div>

      <div className="mx-auto max-w-6xl space-y-20 px-4 pb-20 pt-16 sm:px-6 lg:space-y-24 lg:pt-20">
        <section id="por-que" className="grid scroll-mt-24 gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <h2 className={h2}>{a.why.title}</h2>
          <div className="space-y-5 text-[1.05rem] leading-relaxed text-muted">
            {a.why.paragraphs.map((p) => (
              <p key={p}>
                <Rich text={p} />
              </p>
            ))}
          </div>
        </section>

        <section id="pasos" className="scroll-mt-24">
          <Head title={a.how.title} />
          <ol className="mt-8 grid gap-x-8 gap-y-6 md:grid-cols-3">
            {a.how.steps.map((s, i) => (
              <li key={s.title} className="border-t-2 border-ink pt-4">
                <p className="text-sm text-muted">{a.how.step.replace('{n}', String(i + 1))}</p>
                <p className="mt-1 text-lg font-semibold">{s.title}</p>
                <p className="mt-1.5 leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="que-cambia" className="scroll-mt-24">
          <Head title={a.keeps.title} />
          <div className="mt-8 grid gap-10 md:grid-cols-2">
            <ListBlock title={a.keeps.keepTitle} items={a.keeps.keep} check />
            <ListBlock title={a.keeps.changeTitle} items={a.keeps.change} />
          </div>
        </section>

        <section id="motores" className="scroll-mt-24">
          <Head title={a.engines.title} lead={a.engines.lead} />
          <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-2">
            {[a.engines.fast, a.engines.fallback].map((e) => (
              <div key={e.name} className="bg-surface p-6">
                <p className="text-lg font-semibold">{e.name}</p>
                <p className="mt-2 leading-relaxed text-muted">{e.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="formatos" className="scroll-mt-24">
          <Head title={a.formats.title} lead={a.formats.lead} />
          <div className="soft-scroll mt-8 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[36rem] border-collapse text-left text-[0.95rem]">
              <thead className="bg-sunken text-sm">
                <tr>
                  {a.formats.columns.map((c) => (
                    <th key={c} className="px-5 py-3 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {a.formats.rows.map((r) => (
                  <tr key={r[0]} className="border-t border-line align-top">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-sm font-semibold">{r[0]}</td>
                    <td className="px-5 py-3.5 text-muted">{r[1]}</td>
                    <td className="px-5 py-3.5">{r[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="seguridad" className="scroll-mt-24">
          <Head title={a.security.title} />
          <dl className="mt-8 grid gap-x-10 sm:grid-cols-2">
            {a.security.items.map((s) => (
              <div key={s.title} className="border-t border-line py-5">
                <dt className="font-semibold">{s.title}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{s.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="faq" className="scroll-mt-24">
          <Head title={a.faq.title} />
          <div className="mt-8">
            <Faq />
          </div>
        </section>
      </div>
    </article>
  )
}

function ListBlock({ title, items, check }: { title: string; items: string[]; check?: boolean }) {
  return (
    <div>
      <p className="border-b border-line pb-3 font-semibold">{title}</p>
      <ul className="mt-4 space-y-3">
        {items.map((it) => (
          <li key={it} className="flex gap-3 leading-relaxed">
            {check ? <Check size={17} className="mt-1 shrink-0 text-good" /> : <ArrowRight size={17} className="mt-1 shrink-0 text-muted" />}
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** el archivo como un envase con dos pistas, antes y después de la conversión */
function Envelope() {
  const { pages } = useDict()
  const w = pages.about.why
  const box = (after: boolean) => (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{after ? w.after : w.before}</p>
        <span className="font-mono text-xs text-muted">{w.box}</span>
      </div>
      <div className="mt-4 space-y-2.5">
        <div className={`flex items-center justify-between rounded-xl border px-4 py-3 ${after ? 'border-good/30 bg-good-soft' : 'border-bad/30 bg-bad-soft'}`}>
          <span>
            <span className="block text-sm font-semibold">{w.image}</span>
            <span className={`block text-xs font-semibold ${after ? 'text-good' : 'text-bad'}`}>{after ? w.plays : w.missing}</span>
          </span>
          <span className={`codec ${after ? 'border-good/40 text-good' : 'border-bad/40 text-bad'}`}>{after ? 'H.264' : 'HEVC'}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-line bg-sunken px-4 py-3">
          <span className="text-sm font-semibold">{w.sound}</span>
          <span className="codec border-line text-muted">AAC</span>
        </div>
      </div>
    </div>
  )
  return (
    <div className="grid items-center gap-3 rounded-2xl bg-sunken p-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:p-5">
      {box(false)}
      <span className="mx-auto grid h-9 w-9 rotate-90 place-items-center rounded-full border border-line bg-surface text-muted sm:rotate-0">
        <ArrowRight size={17} />
      </span>
      {box(true)}
    </div>
  )
}
