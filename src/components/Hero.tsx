import { Link } from 'react-router-dom'
import { ArrowRight, FolderOpen, TriangleAlert, Upload, X } from 'lucide-react'
import { useDict } from '../i18n'

/**
 * portada de la vista principal. la zona para soltar videos ocupa el centro, porque es la herramienta misma,
 * y debajo una franja explica el aviso de Windows y de dónde suelen venir los videos en HEVC.
 */
export function Hero({ openFiles, openFolder }: { openFiles: () => void; openFolder: () => void }) {
  const { hero } = useDict()

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pt-14">
        <div className="max-w-3xl">
          <h1 className="rise text-[2.3rem] font-semibold leading-[1.05] sm:text-[3.2rem]">{hero.title}</h1>
          <p className="rise mt-4 max-w-2xl text-[1.05rem] leading-relaxed text-muted sm:text-lg" style={{ animationDelay: '80ms' }}>
            {hero.subtitle}
          </p>
        </div>

        {/* zona de entrada. los videos también se pueden soltar en cualquier otra parte de la página */}
        <div
          className="rise mt-8 flex min-h-[19rem] flex-col items-center justify-center rounded-2xl border border-line bg-sunken px-5 py-10 text-center sm:min-h-[22rem]"
          style={{ animationDelay: '160ms' }}
        >
          <span className="grid h-14 w-14 place-items-center rounded-full border border-line bg-surface text-brand">
            <Upload size={24} />
          </span>
          <p className="mt-5 text-xl font-semibold sm:text-2xl">{hero.dropTitle}</p>
          <p className="mt-2 max-w-lg text-[0.95rem] leading-relaxed text-muted">{hero.dropText}</p>
          <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <button className="btn-primary h-12 px-6 text-[0.95rem]" onClick={openFiles}>
              <Upload size={18} /> {hero.pickFiles}
            </button>
            <button className="btn-ghost h-12 px-5 text-[0.95rem]" onClick={openFolder}>
              <FolderOpen size={17} /> {hero.pickFolder}
            </button>
          </div>
        </div>

        <ul className="rise mt-6 grid gap-x-8 gap-y-3 text-[0.95rem] sm:grid-cols-3" style={{ animationDelay: '240ms' }}>
          {hero.facts.map((f) => (
            <li key={f.title} className="border-l-2 border-line pl-4">
              <p className="font-semibold">{f.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-y border-line bg-sunken">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center lg:py-20">
          <div>
            <h2 className="text-[1.75rem] font-semibold leading-tight sm:text-[2.2rem]">{hero.error.title}</h2>
            <div className="mt-4 space-y-4 leading-relaxed text-muted">
              {hero.error.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <Link to="/como-funciona" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-brand hover:underline">
              {hero.error.more} <ArrowRight size={16} />
            </Link>
          </div>
          <CodecDialog title={hero.error.dialogTitle} text={hero.error.dialogText} file={hero.error.dialogFile} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <h2 className="max-w-2xl text-[1.75rem] font-semibold leading-tight sm:text-[2.2rem]">{hero.sources.title}</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">{hero.sources.text}</p>
        <dl className="mt-10 grid gap-x-10 sm:grid-cols-2">
          {hero.sources.items.map((s) => (
            <div key={s.name} className="border-t border-line py-5">
              <dt className="font-semibold">{s.name}</dt>
              <dd className="mt-1 text-[0.95rem] leading-relaxed text-muted">{s.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}

/** ventana de reproductor con el aviso de códec, dibujada de forma genérica y sin marcas */
function CodecDialog({ title, text, file }: { title: string; text: string; file: string }) {
  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-xl border border-line bg-surface shadow-lift">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="truncate text-sm text-muted">{file}</span>
        <X size={15} className="shrink-0 text-muted" />
      </div>
      <div className="grid aspect-video place-items-center bg-[#0d0f0e] p-6 text-center text-white">
        <div className="flex max-w-xs flex-col items-center gap-3">
          <TriangleAlert size={30} className="text-[#f0c25a]" />
          <p className="font-semibold leading-snug">{title}</p>
          <p className="text-sm leading-relaxed text-white/70">{text}</p>
          <span className="font-mono text-xs text-white/50">0xc00d5212</span>
        </div>
      </div>
    </div>
  )
}
