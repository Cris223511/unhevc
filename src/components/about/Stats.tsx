import { useEffect, useState } from 'react'
import { fetchTotal } from '../../lib/stats'
import { useDict } from '../../i18n'
import { Odometer } from './Odometer'
import { useInView } from './Reveal'

/** cifras grandes cuyos dígitos giran al aparecer en pantalla. la primera es el total global de videos convertidos */
export function Stats() {
  const { pages } = useDict()
  const [ref, seen] = useInView<HTMLDListElement>()
  const [total, setTotal] = useState<number | null>(null)
  // la cifra se vuelve a pedir cada medio minuto y al regresar a la pestaña, así se actualiza sin recargar la página
  useEffect(() => {
    let alive = true
    const load = () =>
      void fetchTotal().then((v) => {
        if (alive && v !== null) setTotal(v)
      })
    const onVisible = () => document.visibilityState === 'visible' && load()
    load()
    const id = window.setInterval(onVisible, 30000)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  // la cifra global solo aparece cuando el servidor la entrega. sin ella quedan las otras tres
  const items = pages.about.stats.flatMap((s) => (s.live ? (total === null ? [] : [{ ...s, value: String(total) }]) : [s]))

  return (
    <dl ref={ref} className={`grid gap-px overflow-hidden rounded-2xl border border-line bg-line ${items.length === 4 ? 'grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
      {items.map((s) => {
        const n = Number(s.value)
        const numeric = Number.isFinite(n)
        return (
          <div
            key={s.label}
            className="bg-surface px-5 py-6"
          >
            <dd className="text-4xl font-semibold tracking-tight tabular-nums sm:text-[2.75rem]">
              {numeric ? <Odometer value={n} active={seen} /> : <span className={`inline-block transition-all duration-700 ${seen ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>{s.value}</span>}
            </dd>
            <dt className="mt-2 text-sm text-muted">{s.label}</dt>
          </div>
        )
      })}
    </dl>
  )
}
