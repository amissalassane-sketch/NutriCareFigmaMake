/*
 * NutriCare : ouverture même sans réseau.
 * - Pages : réseau d'abord, sinon la dernière version gardée.
 * - Fichiers de l'app (JS, CSS, images, polices) : gardés après le premier chargement.
 * - Le serveur de données (Supabase) n'est jamais mis en cache : la synchronisation
 *   reprend d'elle-même au retour du réseau, les données locales restent dans l'app.
 * Changer VERSION pour vider les anciens caches.
 */
const VERSION = 'nutricare-v1'
const SHELL = '/index.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll([SHELL, '/icons/icon-192.png', '/favicon.svg']))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const isStatic = (url) =>
  (url.origin === self.location.origin && /^\/(assets|images|landing|icons)\//.test(url.pathname)) ||
  url.hostname === 'fonts.googleapis.com' ||
  url.hostname === 'fonts.gstatic.com'

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  // Pages de l'app : réseau d'abord, la copie gardée seulement sans réseau.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(VERSION).then((cache) => cache.put(SHELL, copy))
          return response
        })
        .catch(() => caches.match(SHELL)),
    )
    return
  }

  if (!isStatic(url)) return

  // Fichiers de l'app : la copie gardée si elle existe, sinon le réseau (et on la garde).
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok || response.type === 'opaque') {
            const copy = response.clone()
            caches.open(VERSION).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
