"use client"

import { useEffect } from "react"

export default function RegisterServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return
    }

    navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      console.warn("No se pudo registrar el service worker", error)
    })
  }, [])

  return null
}
