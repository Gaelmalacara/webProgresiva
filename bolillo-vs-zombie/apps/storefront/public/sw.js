const CACHE_PREFIX = "bolillo-pwa-"
const CACHE_NAME = `${CACHE_PREFIX}v2`
const OFFLINE_PAGE = "/offline.html"
const PUBLIC_PAGES = ["", "/arte", "/nosotros", "/store"]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.add(new Request(OFFLINE_PAGE, { cache: "reload" }))
    ).then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  )
})

function isPublicAsset(url) {
  return url.origin === self.location.origin && (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/pwa/") ||
    url.pathname === "/favicon.ico"
  )
}

async function saveAsset(cache, url) {
  if (await cache.match(url)) {
    return
  }

  const response = await fetch(url, { credentials: "omit" })
  if (response.ok && !response.redirected) {
    await cache.put(url, response)
  }
}

async function savePage(cache, path) {
  // The shared browser cache must only contain guest HTML.
  const response = await fetch(path, {
    credentials: "omit",
    cache: "no-store",
    headers: { Accept: "text/html" },
  })
  if (!response.ok || response.redirected ||
      !response.headers.get("content-type")?.includes("text/html")) {
    return false
  }

  const html = await response.clone().text()
  const assets = new Set()
  for (const [, value] of html.matchAll(/\b(?:src|href)=["'](\/(?!\/)[^"'<>]+)["']/g)) {
    const url = new URL(value.replaceAll("&amp;", "&"), response.url)
    if (isPublicAsset(url)) {
      assets.add(url.href)
    }
  }
  await Promise.allSettled([...assets].map((url) => saveAsset(cache, url)))
  await cache.put(path, response)
  return true
}

self.addEventListener("message", (event) => {
  const { type, countryCode } = event.data ?? {}
  if (type !== "PREPARE_OFFLINE" || !/^[a-z]{2}$/.test(countryCode)) {
    return
  }

  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    const home = `/${countryCode}`
    await Promise.allSettled(PUBLIC_PAGES.map(async (page) => {
      if (await savePage(cache, home + page) && page === "") {
        await cache.put("/", Response.redirect(new URL(home, self.location.origin)))
      }
    }))
  })())
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return
  }

  if (request.mode === "navigate" && !/^\/api(?:\/|$)/.test(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        if (response.status < 500) {
          return response
        }
        const cache = await caches.open(CACHE_NAME)
        return (await cache.match(url.pathname.replace(/\/$/, "") || "/")) ?? response
      } catch {
        const cache = await caches.open(CACHE_NAME)
        const path = url.pathname.replace(/\/$/, "") || "/"
        return (await cache.match(path)) ?? (await cache.match(OFFLINE_PAGE)) ?? Response.error()
      }
    })())
  } else if (isPublicAsset(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME)
      return (await cache.match(request)) ?? fetch(request)
    })())
  }
})
