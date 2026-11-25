import { getBaseURL } from "@lib/util/env"
import { Metadata } from "next"
import AnalyticsTracker from "@modules/analytics/components/analytics-tracker"
import { defaultTheme, initializeTheme } from "@lib/util/theme"
import "styles/globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme={defaultTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body>
        <AnalyticsTracker />
        <main className="relative">{props.children}</main>
      </body>
    </html>
  )
}
