import { getBaseURL } from "@lib/util/env"
import { Metadata, Viewport } from "next"
import AnalyticsTracker from "@modules/analytics/components/analytics-tracker"
import RegisterServiceWorker from "./register-service-worker"
import { defaultTheme, initializeTheme } from "@lib/util/theme"
import "styles/globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
  manifest: "/manifest.webmanifest",
  icons: { apple: "/pwa/apple-touch-icon.png" },
}

export const viewport: Viewport = {
  themeColor: "#171a16",
}

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme={defaultTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body>
        <RegisterServiceWorker />
        <AnalyticsTracker />
        <main className="relative">{props.children}</main>
      </body>
    </html>
  )
}
