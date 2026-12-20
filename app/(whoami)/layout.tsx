import type React from "react"
import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { LanguageProvider } from "@/components/providers/language-context"
import { WhoamiMotionProvider } from "@/components/whoami/motion-context"
import "@/app/(whoami)/whoami.css"

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz", "wdth"],
  display: "swap",
  variable: "--font-bricolage",
})

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F5F3",
}

export const metadata: Metadata = {
  metadataBase: new URL("https://whoami.yacine-hamadouche.me"),
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.png", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  title: "Yacine, whoami",
  description:
    "Carnet personnel hors CV de Yacine Hamadouche : garage de rêve, destinations, culture et moteur ASCII temps réel.",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    alternateLocale: ["en_US"],
    url: "https://whoami.yacine-hamadouche.me",
    siteName: "yacine20005",
    title: "Yacine, whoami",
    description:
      "Carnet personnel propulsé par un moteur ASCII temps réel : Honda NSX, Ferrari SF90 Stradale, Kimera K39, Monaco GP et culture.",
  },
  twitter: {
    card: "summary",
    title: "Yacine, whoami",
    description: "Certified caffeine addict. Real-time ASCII personal site.",
  },
}

export default function WhoamiRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="fr"
      style={{ backgroundColor: "#F5F5F3" }}
      suppressHydrationWarning
    >
      <body
        className={`${bricolage.variable} bg-[#F5F5F3] text-[#0D0D0F] font-bricolage antialiased`}
      >
        <LanguageProvider>
          <WhoamiMotionProvider>{children}</WhoamiMotionProvider>
        </LanguageProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
