import Image from 'next/image'
import Link from 'next/link'
import { Icon } from '@iconify/react'
import { FooterLinks } from '@/app/api/footerlinks'
import { getCatalog } from '@/lib/catalog'
import { summariseZones } from '@/lib/propertyFilters'

const Footer = async () => {
  const zones = summariseZones(await getCatalog()).filter(z => z.zone !== 'Other areas').slice(0, 6)

  return (
    <footer className="mt-24 bg-forest-deep text-[#edf1ee]">
      <div className="wrap pb-8 pt-16">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Image src="/images/header/logo-light.png" alt="Bangalore Realtors" width={756} height={299} unoptimized className="h-14 w-auto" />
            <p className="mt-6 max-w-sm text-[0.9375rem] leading-relaxed text-white/65">
              Independent advice on new and ready homes in Bangalore, from shortlisting and site visits to loans and registration.
            </p>
            <Link href="/contactus" className="mt-7 inline-flex rounded-lg bg-gold-soft px-6 py-3 text-sm font-semibold text-[#14201c] transition-colors hover:bg-white">
              Talk to an advisor
            </Link>
          </div>

          <nav aria-label="Footer" className="md:col-span-2">
            <h2 className="font-display text-lg text-white">Explore</h2>
            <ul className="mt-4 space-y-3">
              {FooterLinks.map(l => (
                <li key={l.href}><Link href={l.href} className="text-[0.9375rem] text-white/65 hover:text-white">{l.label}</Link></li>
              ))}
            </ul>
          </nav>

          {zones.length > 0 && (
            <nav aria-label="Popular localities" className="md:col-span-2">
              <h2 className="font-display text-lg text-white">Localities</h2>
              <ul className="mt-4 space-y-3">
                {zones.map(z => (
                  <li key={z.zone}>
                    <Link href={`/properties?zone=${encodeURIComponent(z.zone)}`} className="text-[0.9375rem] text-white/65 hover:text-white">{z.zone}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="md:col-span-3">
            <h2 className="font-display text-lg text-white">Contact</h2>
            <ul className="mt-4 space-y-3 text-[0.9375rem] text-white/65">
              <li><a href="tel:+918296383275" className="inline-flex items-center gap-2 hover:text-white"><Icon icon="ph:phone" aria-hidden="true" /> +91 82963 83275</a></li>
              <li><a href="mailto:info@bangalorerealtors.com" className="inline-flex items-center gap-2 hover:text-white"><Icon icon="ph:envelope-simple" aria-hidden="true" /> info@bangalorerealtors.com</a></li>
              <li className="inline-flex items-start gap-2"><Icon icon="ph:map-pin" className="mt-1" aria-hidden="true" /> Koramangala, Bangalore 560095</li>
              <li>
                <Link href="https://www.linkedin.com/company/bangalore-realtors/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-white">
                  <Icon icon="ph:linkedin-logo" aria-hidden="true" /> LinkedIn
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-white/12 pt-6 text-sm text-white/55">
          <p>©2026 Bangalore Realtors. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="#" className="hover:text-white">Terms of service</Link>
            <Link href="#" className="hover:text-white">Privacy policy</Link>
            <p>
              Designed by{' '}
              <a href="https://unitechlabs.io" target="_blank" rel="noopener noreferrer" className="font-semibold text-gold-soft underline underline-offset-4 hover:text-white">
                Unitechlabs
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
