import { useEffect, useRef, useState } from 'react'
import { ConsentPanel } from '../components/ConsentPanel'
import { scrollToTarget } from '../lib/lenis'
import { useDict } from '../i18n'

/** cada bloque de texto de una sección puede ser un párrafo, un subtítulo, una lista con viñetas o una numerada */
type Block = string | { sub: string } | { ul: string[] } | { ol: string[] }

/** los textos pueden marcar con **doble asterisco** lo que conviene resaltar en negrita */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-ink">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  )
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (typeof b === 'string') return <p key={i}><Rich text={b} /></p>
        if ('sub' in b) return <h3 key={i} className="pt-3 text-lg font-semibold text-ink">{b.sub}</h3>
        if ('ul' in b) {
          return (
            <ul key={i} className="list-disc space-y-2 pl-6 marker:text-muted">
              {b.ul.map((li) => (
                <li key={li}><Rich text={li} /></li>
              ))}
            </ul>
          )
        }
        return (
          <ol key={i} className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-muted">
            {b.ol.map((li) => (
              <li key={li}><Rich text={li} /></li>
            ))}
          </ol>
        )
      })}
    </>
  )
}

/** páginas de textos largos, con secciones numeradas y un índice lateral que acompaña la lectura */
export default function Legal({ which }: { which: 'privacy' | 'terms' | 'cookies' }) {
  const { pages } = useDict()
  const doc = pages[which]
  const [active, setActive] = useState(0)

  // mientras la página se desliza hacia una sección elegida, el resaltado no salta por las que va pasando
  const lockUntil = useRef(0)

  // la sección activa es la última cuyo inicio ya pasó por debajo de la cabecera
  useEffect(() => {
    const els = doc.sections.map((_, i) => document.getElementById(`sec-${i}`)).filter(Boolean) as HTMLElement[]
    const update = () => {
      if (performance.now() < lockUntil.current) return
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      let current = 0
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= 140) current = i
      })
      setActive(atEnd ? els.length - 1 : current)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [doc])

  const goTo = (e: React.MouseEvent, i: number) => {
    e.preventDefault()
    const target = document.getElementById(`sec-${i}`)
    if (!target) return
    lockUntil.current = performance.now() + 1400
    setActive(i)
    // se pasa la posición exacta, dejando 96 px libres bajo la cabecera, igual que el margen de cada sección
    scrollToTarget(target.getBoundingClientRect().top + window.scrollY - 96)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-3xl">
        <h1 className="text-[2.3rem] font-semibold leading-[1.05] sm:text-[3rem]">{doc.title}</h1>
        <p className="mt-3 text-sm text-muted">{pages.updated}</p>
        <p className="mt-6 text-[1.05rem] leading-relaxed text-muted">{doc.intro}</p>
        {doc.summary.length > 0 && (
          <div className="mt-8 rounded-2xl border border-line bg-sunken p-5 sm:p-6">
            <p className="font-semibold">{pages.summary}</p>
            <ul className="mt-3 space-y-2 leading-relaxed">
              {doc.summary.map((li) => (
                <li key={li} className="flex gap-3">
                  <span className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                  <span>
                    <Rich text={li} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </header>

      <div className="mt-14 grid gap-10 lg:grid-cols-[250px_minmax(0,1fr)]">
        <nav className="hidden lg:block" aria-label={pages.toc}>
          <div data-lenis-prevent="" className="soft-scroll sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1">
            <p className="mb-3 text-sm font-semibold">{pages.toc}</p>
            <ul className="border-l border-line">
              {doc.sections.map((s, i) => (
                <li key={s.h}>
                  <a
                    href={`#sec-${i}`}
                    onClick={(e) => goTo(e, i)}
                    className={`-ml-px flex gap-2 border-l-2 py-1.5 pl-4 text-[0.85rem] leading-snug transition-colors ${
                      active === i ? 'border-ink font-semibold text-ink' : 'border-transparent text-muted hover:text-ink'
                    }`}
                  >
                    <span className="tabular-nums">{i + 1}.</span>
                    <span>{s.h}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="max-w-3xl space-y-12">
          {which === 'cookies' && <ConsentPanel />}
          {doc.sections.map((s, i) => (
            <div key={s.h}>
              <section id={`sec-${i}`} data-i={i} className="scroll-mt-24">
              <h2 className="border-b border-line pb-3 text-2xl font-semibold">
                <span className="mr-2 text-muted tabular-nums">{i + 1}.</span>
                {s.h}
              </h2>
              <div className="mt-4 space-y-4 text-[1.0rem] leading-[1.75] text-ink/85">
                <Blocks blocks={s.p as Block[]} />
              </div>
              </section>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
