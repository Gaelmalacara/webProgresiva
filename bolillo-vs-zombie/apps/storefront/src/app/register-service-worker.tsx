"use client"

import { useEffect } from "react"

export default function RegisterServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return
    }

    const workers = navigator.serviceWorker
    let disposed = false
    let preparedWorker: ServiceWorker | null = null

    function prepare(worker: ServiceWorker | null) {
      const countryCode = window.location.pathname.split("/")[1]
      if (disposed || !worker || worker === preparedWorker ||
          !navigator.onLine || !/^[a-z]{2}$/.test(countryCode)) {
        return
      }

      worker.postMessage({ type: "PREPARE_OFFLINE", countryCode })
      preparedWorker = worker
    }

    function onControllerChange() {
      prepare(workers.controller)
    }

    function onReconnect() {
      preparedWorker = null
      onControllerChange()
    }

    workers.addEventListener("controllerchange", onControllerChange)
    window.addEventListener("online", onReconnect)
    workers.register("/sw.js").then(() => workers.ready).then((registration) => {
      prepare(registration.active)
    }).catch((error: unknown) => {
      console.warn("No se pudo registrar el service worker", error)
    })

    return () => {
      disposed = true
      workers.removeEventListener("controllerchange", onControllerChange)
      window.removeEventListener("online", onReconnect)
    }
  }, [])

  return null
}
