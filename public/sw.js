// Service worker de la version téléphone (D-63) : garde l'appli et le contenu pour s'en servir sans Wi-Fi.
// La synchronisation (/api) passe toujours par le réseau. Il n'est enregistré que sur le téléphone.
const CACHE = 'legendary-devops-v1'

// Fichiers de l'appli : la page, puis les scripts, styles et polices qu'elle charge.
async function fichiersDeLAppli() {
  const page = await (await fetch('./', { cache: 'no-store' })).text()
  const urls = new Set(['./', './data/dataApp.json', './manifest.webmanifest', './icon.svg', './icon.png'])
  const styles = []
  for (const [, url] of page.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+)"/g)) {
    urls.add('./' + url)
    if (url.endsWith('.css')) styles.push('./' + url)
  }
  for (const css of styles) {
    const texte = await (await fetch(css)).text()
    for (const [, url] of texte.matchAll(
      /url\(\s*["']?(?:\.\/|\/assets\/|\.\.\/assets\/)?([^"')]+\.(?:woff2?|ttf|svg|png))["']?\s*\)/g,
    ))
      urls.add('./assets/' + url.replace(/^.*\//, ''))
  }
  return [...urls]
}

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      for (const url of await fichiersDeLAppli()) {
        try {
          await cache.add(new Request(url, { cache: 'no-store' }))
        } catch {
          /* fichier facultatif (police non utilisée) : ignoré */
        }
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      for (const nom of await caches.keys()) if (nom !== CACHE) await caches.delete(nom)
      await self.clients.claim()
    })(),
  )
})

// Réseau d'abord (PC allumé : dernière version), sinon la copie gardée. Les assets ont un nom unique : cache d'abord.
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  const cleCache = url.pathname === '/' || url.pathname === '/index.html' ? './' : url.pathname
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      if (url.pathname.startsWith('/assets/')) {
        const copie = await cache.match(cleCache)
        if (copie) return copie
      }
      try {
        const controle = new AbortController()
        const minuteur = setTimeout(() => controle.abort(), 4000)
        const res = await fetch(event.request, { signal: controle.signal })
        clearTimeout(minuteur)
        if (res.ok) await cache.put(cleCache, res.clone())
        return res
      } catch (e) {
        const copie = await cache.match(cleCache)
        if (copie) return copie
        throw e
      }
    })(),
  )
})
