import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { VercelMetrics } from '@/components/providers/VercelMetrics'
import { I18nProvider } from '@/lib/i18n/client'
import { MotionProvider } from '@/components/providers/MotionProvider'
import { getDictionary } from '@/lib/i18n/server'
import { connection } from 'next/server'
import './globals.css'

// The room's, desk's and Catan's pixel lettering. `size-adjust` draws it larger than its CSS size everywhere at once;
// globals.css thickens it.
const pixelFont = localFont({
  src: '../fonts/Minecraft.ttf',
  variable: '--font-pixel',
  display: 'swap',
  preload: false,
  declarations: [{ prop: 'size-adjust', value: '133%' }],
})

const baseUrl = 'https://ahmedyhussain.com'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1a1210',
}

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'Ahmed Hussain \u00b7 Law, Computing & Technology',
    template: '%s | Ahmed Hussain',
  },
  description:
    'Personal website of Ahmed Hussain, a BComp / LLB(Hons) candidate at the Australian National University, working where law meets computing and the governance of artificial intelligence.',
  keywords: [
    'Ahmed Hussain',
    'Canberra tutor',
    'legal technology',
    'computing student',
    'law student',
    'ANU',
    'cybersecurity',
    'artificial intelligence',
  ],
  authors: [{ name: 'Ahmed Hussain', url: baseUrl }],
  creator: 'Ahmed Hussain',
  openGraph: {
    type: 'website',
    locale: 'en_AU',
    url: baseUrl,
    siteName: 'Ahmed Hussain',
    title: 'Ahmed Hussain \u00b7 Law, Computing & Technology',
    description:
      'BComp / LLB(Hons) candidate at ANU, working where law meets computing and the governance of AI.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ahmed Hussain \u00b7 Law, Computing & Technology',
    description:
      'BComp / LLB(Hons) candidate at ANU, working where law meets computing and the governance of AI.',
  },
  alternates: { canonical: baseUrl },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Render per request: the CSP nonce (src/middleware.ts) is new on every
  // response, and a prerendered page would carry inline scripts without it.
  await connection()
  const dict = await getDictionary()

  return (
    // The cookbook's script puts the visitor's light or dark choice on <html> before hydration.
    <html lang="en" className={pixelFont.variable} suppressHydrationWarning>
      <body>
        <I18nProvider locale="en" dict={dict}>
          <MotionProvider>{children}</MotionProvider>
        </I18nProvider>
        <VercelMetrics />
      </body>
    </html>
  )
}
