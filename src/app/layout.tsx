import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import { AppAnalytics } from "@/presentation/components/analytics"
import { LenisProvider } from "@/presentation/providers/lenis-provider"
import ClickSpark from "@/presentation/providers/click-spark"
import "./globals.css"

const _inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
})

const _jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

// Pages read the repository (DB) per request; never prerender them at build time.
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "SabayBili — Money clear. Handover easy.",
  description: "Track pasabuy batches, buyer orders, Japan receipts, exchange rates, payments, and handovers in one place.",
  keywords: ["pasabuy", "order tracker", "buyer payments", "Japan shopping"],
}

export const viewport: Viewport = {
  themeColor: "#AFFF00",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className={`font-sans antialiased`}>
        <ClickSpark
          sparkColor="#AFFF00"
          sparkSize={12}
          sparkRadius={20}
          sparkCount={8}
          duration={400}
          easing="ease-out"
        >
          <LenisProvider>{children}</LenisProvider>
        </ClickSpark>
        <AppAnalytics />
      </body>
    </html>
  )
}
