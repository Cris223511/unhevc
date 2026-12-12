import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Collapse } from '../Collapse'
import { useDict } from '../../i18n'

/** preguntas que se abren deslizando, y solo una a la vez para que la página no crezca sin control */
export function Faq() {
  const { pages } = useDict()
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="divide-y divide-line border-y border-line">
      {pages.about.faq.items.map((it, i) => {
        const on = open === i
        return (
          <div key={it.q}>
            <button
              onClick={() => setOpen(on ? null : i)}
              aria-expanded={on}
              className="flex w-full items-center justify-between gap-4 py-4 text-left"
            >
              <span className="text-[1.05rem] font-semibold">{it.q}</span>
              <ChevronDown size={20} className={`shrink-0 text-muted transition-transform duration-300 ${on ? 'rotate-180' : ''}`} />
            </button>
            <Collapse open={on} fade={false}>
              <p className="max-w-3xl pb-5 leading-relaxed text-muted">{it.a}</p>
            </Collapse>
          </div>
        )
      })}
    </div>
  )
}
