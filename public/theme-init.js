// el tema se aplica antes de pintar para que no haya un destello al cargar. sin preferencia guardada se usa el claro
try {
  var t = localStorage.getItem('unhevc-theme')
  document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light')
} catch (e) {
  document.documentElement.setAttribute('data-theme', 'light')
}
