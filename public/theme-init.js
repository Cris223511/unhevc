// el tema se aplica antes de pintar para que no haya un destello claro. sin preferencia guardada se usa el oscuro
try {
  var t = localStorage.getItem('unhevc-theme')
  document.documentElement.setAttribute('data-theme', t === 'light' ? 'light' : 'dark')
} catch (e) {
  document.documentElement.setAttribute('data-theme', 'dark')
}
