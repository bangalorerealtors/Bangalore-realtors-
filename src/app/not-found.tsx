import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Page not found | Bangalore Realtors' }

export default function NotFound() {
  return (
    <main className="wrap py-24 md:py-36">
      <p className="font-display text-7xl font-medium text-gold-text">404</p>
      <h1 className="mt-4 max-w-2xl font-display text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.02em] text-ink">
        We could not find that page
      </h1>
      <p className="mt-4 max-w-md text-lg text-muted">It may have moved or the link may be wrong. Try the property search instead.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/properties" className="rounded-lg bg-cta px-7 py-3.5 font-semibold text-cta-ink hover:bg-cta-hover">Browse properties</Link>
        <Link href="/" className="rounded-lg border border-ink px-7 py-3.5 font-semibold text-ink hover:bg-ink hover:text-paper">Go home</Link>
      </div>
    </main>
  )
}
