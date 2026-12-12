import { Link } from 'react-router-dom'

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Unhevc">
      <img src="/logo-256.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
      <span className="text-[1.25rem] font-bold tracking-tight">Unhevc</span>
    </Link>
  )
}
