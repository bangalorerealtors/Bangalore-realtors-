'use client'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Icon } from '@iconify/react'
import { navLinks } from '@/app/api/navlink'

const PHONE_HREF = 'tel:+918296383275'
const PHONE_TEXT = '+91 82963 83275'

const Header: React.FC = () => {
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [mapSoon, setMapSoon] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); setMapSoon(false) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))
  const dark = mounted && resolvedTheme === 'dark'

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
          <Link href="/" aria-label="Bangalore Realtors, home" className="shrink-0">
            <Image src="/images/header/logo-ink.png" alt="Bangalore Realtors" width={756} height={299} priority unoptimized className="h-11 w-auto dark:hidden" />
            <Image src="/images/header/logo-light.png" alt="" aria-hidden="true" width={756} height={299} priority unoptimized className="hidden h-11 w-auto dark:block" />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-8">
              {navLinks.map(l => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={isActive(l.href) ? 'page' : undefined}
                    className={`relative py-2 text-[0.9375rem] font-medium transition-colors ${isActive(l.href) ? 'text-ink' : 'text-muted hover:text-ink'}`}
                  >
                    {l.label}
                    {isActive(l.href) && <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-gold" />}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMapSoon(true)}
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-ink xl:inline-flex"
            >
              <Icon icon="ph:map-trifold" className="text-lg" aria-hidden="true" /> Map view
            </button>
            <a href={PHONE_HREF} className="hidden items-center gap-2 text-sm font-semibold text-ink md:inline-flex">
              <Icon icon="ph:phone" className="text-lg text-gold-text" aria-hidden="true" /> {PHONE_TEXT}
            </a>
            <button
              type="button"
              onClick={() => setTheme(dark ? 'light' : 'dark')}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink hover:border-ink"
            >
              <Icon icon={dark ? 'ph:sun' : 'ph:moon'} className="text-lg" aria-hidden="true" />
            </button>
            <Link href="/contactus" className="hidden rounded-lg bg-cta px-5 py-2.5 text-sm font-semibold text-cta-ink transition-colors hover:bg-cta-hover sm:inline-flex">
              Enquire
            </Link>
            <button
              type="button"
              onClick={() => setOpen(o => !o)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="grid h-10 w-10 place-items-center rounded-lg border border-line text-ink lg:hidden"
            >
              <Icon icon={open ? 'ph:x' : 'ph:list'} className="text-xl" aria-hidden="true" />
            </button>
          </div>
        </div>

        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-paper lg:hidden">
            <ul className="wrap py-2">
              {navLinks.map(l => (
                <li key={l.href} className="border-b border-line last:border-0">
                  <Link href={l.href} aria-current={isActive(l.href) ? 'page' : undefined} className={`flex items-center justify-between py-4 font-display text-2xl ${isActive(l.href) ? 'text-ink' : 'text-muted'}`}>
                    {l.label}
                    {isActive(l.href) && <span className="h-0.5 w-6 bg-gold" />}
                  </Link>
                </li>
              ))}
              <li className="flex flex-wrap gap-3 py-4">
                <Link href="/contactus" className="flex-1 rounded-lg bg-cta px-5 py-3 text-center text-sm font-semibold text-cta-ink">Enquire</Link>
                <a href={PHONE_HREF} className="flex-1 rounded-lg border border-ink px-5 py-3 text-center text-sm font-semibold text-ink">Call us</a>
              </li>
            </ul>
          </nav>
        )}
      </header>

      {mapSoon && (
        <div className="fixed inset-0 z-[9999] grid place-items-center bg-ink/60 p-4 backdrop-blur-sm" onClick={() => setMapSoon(false)} role="dialog" aria-modal="true" aria-label="Map view">
          <div className="w-full max-w-sm rounded-2xl bg-surface p-8 text-center" onClick={e => e.stopPropagation()}>
            <h3 className="font-display text-2xl font-medium text-ink">Map view is coming soon</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              We are building a map so you can explore projects by location. Until then, use the locality filter on the properties page.
            </p>
            <div className="mt-6 flex gap-3">
              <Link href="/properties" onClick={() => setMapSoon(false)} className="flex-1 rounded-lg bg-cta px-4 py-3 text-sm font-semibold text-cta-ink">Browse properties</Link>
              <button type="button" onClick={() => setMapSoon(false)} className="flex-1 rounded-lg border border-line px-4 py-3 text-sm font-semibold text-ink">Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Header
