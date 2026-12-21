import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function atiServiceWorker(): Plugin {
  return {
    name: 'ati-service-worker',
    apply: 'build',
    closeBundle() {
      const outDir = join(process.cwd(), 'dist')
      const files: string[] = []
      const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
          const path = join(dir, name)
          if (statSync(path).isDirectory()) walk(path)
          else if (name !== 'sw.js') files.push('/' + relative(outDir, path).split('\\').join('/'))
        }
      }
      walk(outDir)
      const precache = [...new Set(['/', '/index.html', '/manifest.webmanifest', ...files])]
      const cacheName = `ati-${Date.now().toString(36)}`
      writeFileSync(join(outDir, 'sw.js'), serviceWorkerSource(cacheName, precache))
    },
  }
}

function serviceWorkerSource(cacheName: string, precache: string[]) {
  return `const CACHE = ${JSON.stringify(cacheName)}
const PRECACHE = ${JSON.stringify(precache)}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => {})))
      await self.skipWaiting()
    }),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

function sameOrigin(url) {
  return url.origin === self.location.origin
}

function isNavigation(request, url) {
  return request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')
}

function isStatic(url) {
  return url.pathname.startsWith('/assets/') || /\\.(?:png|svg|jpe?g|webp|ico|woff2?|wasm|webmanifest)$/i.test(url.pathname)
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (!sameOrigin(url)) return

  if (isNavigation(request, url)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE)
      try {
        const response = await fetch(request)
        if (response.ok) {
          await cache.put('/', response.clone())
          await cache.put('/index.html', response.clone())
        }
        return response
      } catch {
        return (await cache.match(request)) || (await cache.match('/')) || (await cache.match('/index.html')) || Response.error()
      }
    })())
    return
  }

  if (!isStatic(url)) return
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const cached = await cache.match(request)
    if (url.pathname.startsWith('/assets/') && cached) return cached
    try {
      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    } catch {
      return cached || Response.error()
    }
  })())
})
`
}

const hstsHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
}

export default defineConfig({
  plugins: [react(), atiServiceWorker()],
  server: {
    host: true,
    port: 5173,
    headers: hstsHeaders,
  },
  preview: {
    headers: hstsHeaders,
  },
  build: {
    outDir: 'dist',
  },
})
