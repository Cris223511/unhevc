// formato de números para mostrar pesos y porcentajes con el idioma activo

export function formatBytes(n: number, locale: string): string {
  if (n < 1024) return `${n} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let v = n / 1024
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  const digits = v >= 100 ? 0 : v >= 10 ? 1 : 2
  return `${v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${units[i]}`
}

/** porcentaje ahorrado para etiquetas, que nunca marca 0% si hubo algo de ahorro */
export function formatSaved(fraction: number, locale: string): string {
  return `${Math.max(1, Math.round(fraction * 100)).toLocaleString(locale)}%`
}

/** duración de un video como 0:42 o 1:05:09 */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** tiempo en palabras cortas, como 45 s, 3 min 10 s o 1 h 12 min, para el tiempo restante y lo que tardó */
export function formatSpan(seconds: number, locale: string): string {
  const s = Math.max(0, Math.round(seconds))
  const n = (v: number) => v.toLocaleString(locale)
  if (s < 60) return `${n(Math.max(1, s))} s`
  const m = Math.floor(s / 60)
  if (m < 60) return s % 60 ? `${n(m)} min ${n(s % 60)} s` : `${n(m)} min`
  const h = Math.floor(m / 60)
  return m % 60 ? `${n(h)} h ${n(m % 60)} min` : `${n(h)} h`
}
