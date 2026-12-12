import { Link } from 'react-router-dom'
import { useT } from '../i18n'

export default function NotFound() {
  const t = useT()
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="rise text-sm font-semibold text-muted">404</p>
      <h1 className="rise mt-2 text-3xl font-semibold" style={{ animationDelay: '80ms' }}>{t('notFound.title')}</h1>
      <p className="rise mt-3 text-muted" style={{ animationDelay: '120ms' }}>{t('notFound.text')}</p>
      <Link to="/" className="rise btn-primary mt-8 h-12 px-6" style={{ animationDelay: '160ms' }}>
        {t('notFound.back')}
      </Link>
    </div>
  )
}
