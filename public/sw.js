const cacheName = 'cc-public-v3'
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(['/mark.svg', '/offline.html', '/campus.webp'])),
  ),
)
self.addEventListener('fetch', (e) => {
  const req = e.request,
    url = new URL(req.url)
  if (
    req.method !== 'GET' ||
    url.origin !== location.origin ||
    url.pathname.startsWith('/api')
  )
    return
  if (req.mode === 'navigate')
    e.respondWith(fetch(req).catch(() => caches.match('/offline.html')))
  else if (
    url.pathname.startsWith('/assets/') ||
    ['/mark.svg', '/campus.webp', '/events.webp'].includes(url.pathname)
  )
    e.respondWith(
      caches.open(cacheName).then(async (c) => {
        const hit = await c.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (
          res.ok &&
          res.type === 'basic' &&
          !res.headers.get('content-type')?.includes('html')
        )
          await c.put(req, res.clone())
        return res
      }),
    )
})
