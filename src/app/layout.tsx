import type { Metadata } from 'next'
import { Figtree, Newsreader } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from 'next-themes'
import NextTopLoader from 'nextjs-toploader'
import WhatsAppButton from '@/components/shared/WhatsAppButton'

// Newsreader (editorial serif) for headlines and prices, Figtree for interface and body text
const sans = Figtree({ subsets: ['latin'], variable: '--font-figtree', display: 'swap' })
const display = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  display: 'swap',
  axes: ['opsz'],
  style: ['normal', 'italic'],
})

export const metadata: Metadata = {
  title: 'Bangalore Realtors - Premium Real Estate in Bangalore',
  description: 'Discover premium residential and commercial properties in Bangalore.',
  openGraph: {
    title: 'Bangalore Realtors - Premium Real Estate in Bangalore',
    description: 'Discover premium residential and commercial properties in Bangalore.',
    url: 'https://bangalorerealtors.com',
    siteName: 'Bangalore Realtors',
    images: [
      {
        url: 'https://bangalorerealtors.com/images/og-image.jpg',
        width: 1200,
        height: 627,
        alt: 'Bangalore Realtors',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bangalore Realtors - Premium Real Estate in Bangalore',
    description: 'Discover premium residential and commercial properties in Bangalore.',
    images: ['https://bangalorerealtors.com/images/header/logo-og.png'],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sans.variable} ${display.variable} font-sans bg-paper text-ink antialiased`}>
        <NextTopLoader color="#a58450" showSpinner={false} />
        <ThemeProvider attribute="class" enableSystem defaultTheme="light">
          {children}
        </ThemeProvider>
        <WhatsAppButton />
      </body>
    </html>
  )
}
