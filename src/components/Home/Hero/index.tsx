import Link from 'next/link'
import { getCatalog } from '@/lib/catalog'
import { BHK_OPTIONS, summariseZones } from '@/lib/propertyFilters'
import { categoryLabel } from '@/lib/propertyCategories'
import CoverImage from '@/components/shared/CoverImage'
import Finder from './Finder'

const FALLBACK = [
  '/images/featuredproperty/image-2.jpg',
  '/images/featuredproperty/image-4.jpg',
  '/images/featuredproperty/image-3.jpg',
]

export default async function Hero() {
  const items = await getCatalog()
  const open = items.filter(i => !i.soldOut)
  const builders = new Set(open.map(i => i.developer).filter(Boolean)).size
  const zones = summariseZones(items).filter(z => z.zone !== 'Other areas')

  const withCover = open.filter(i => i.cover)
  const picks = [...withCover.filter(i => i.featured), ...withCover.filter(i => !i.featured)].slice(0, 3)
  const covers = [0, 1, 2].map(i => ({ src: picks[i]?.cover ?? FALLBACK[i], name: picks[i]?.name ?? 'Bangalore home', slug: picks[i]?.slug }))

  const types = [...new Set(open.map(i => i.category))].map(c => ({ value: c, label: categoryLabel(c) }))
  const bhkPresent = new Set(open.flatMap(i => i.bhks))
  const bhks = BHK_OPTIONS.filter(b => bhkPresent.has(b.value)).map(b => ({ value: b.value, label: b.label }))

  return (
    <>
      <section className="relative isolate overflow-hidden bg-forest-deep text-white">
        {/* depth: a warm glow behind the photos and a cool one at the lower left */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(60rem 36rem at 82% 8%, rgb(165 132 80 / 0.28), transparent 62%), radial-gradient(44rem 30rem at -5% 105%, rgb(22 84 67 / 0.75), transparent 65%), linear-gradient(180deg, #0a2b23 0%, #07201a 100%)',
          }}
        />

        <div className="wrap grid items-center gap-10 pb-44 pt-12 md:pb-48 md:pt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12 lg:pt-20">
          <div>
            <h1 className="font-display text-balance text-[clamp(2.5rem,4.8vw,4.5rem)] font-medium leading-[1.03] tracking-[-0.025em] text-white">
              Find the right home in Bangalore, with advisors who work for you.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
              {open.length > 0
                ? `Browse ${open.length.toLocaleString('en-IN')} projects from ${builders} builders. Filter by locality, budget and possession date, then talk to us before you visit.`
                : 'Browse new and ready projects across Bangalore, then talk to us before you visit.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/properties" className="inline-flex items-center gap-2 rounded-lg bg-gold-soft px-6 py-3.5 text-base font-semibold text-[#14201c] transition-colors hover:bg-white">
                Browse all projects
              </Link>
              <Link href="/contactus" className="inline-flex items-center gap-2 rounded-lg border border-white/35 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:border-white hover:bg-white/10">
                Talk to an advisor
              </Link>
            </div>

            {zones.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                <span className="mr-1 text-sm text-white/60">Popular localities</span>
                {zones.slice(0, 4).map(z => (
                  <Link
                    key={z.zone}
                    href={`/properties?zone=${encodeURIComponent(z.zone)}`}
                    className="rounded-full border border-white/25 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:border-gold-soft hover:text-gold-soft"
                  >
                    {z.zone}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* arch-topped photos: the page's one signature shape */}
          <div className="relative hidden h-[34rem] lg:block">
            {/* gold outline arch, offset behind the tallest photo */}
            <div aria-hidden="true" className="arch absolute left-[calc(28%+14px)] top-[-14px] h-[30rem] w-[44%] border border-gold/70" />
            <div className="arch arch-rise absolute bottom-0 left-0 h-[24rem] w-[44%] overflow-hidden bg-forest" style={{ animationDelay: '0.05s' }}>
              <CoverImage src={covers[0].src} alt="" className="h-full w-full object-cover" priority />
            </div>
            <div className="arch arch-rise absolute left-[28%] top-0 h-[30rem] w-[44%] overflow-hidden bg-forest shadow-2xl shadow-black/40" style={{ animationDelay: '0.2s' }}>
              <CoverImage src={covers[1].src} alt="" className="h-full w-full object-cover" priority />
            </div>
            <div className="arch arch-rise absolute bottom-6 right-0 h-[21rem] w-[40%] overflow-hidden bg-forest" style={{ animationDelay: '0.35s' }}>
              <CoverImage src={covers[2].src} alt="" className="h-full w-full object-cover" />
            </div>
            {/* the logo's gold swoosh */}
            <svg className="absolute -bottom-2 left-[-4%] w-[108%]" viewBox="0 0 600 40" fill="none" aria-hidden="true">
              <path d="M0 34 C150 4 450 4 600 34" stroke="var(--gold-soft)" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>

          {/* phones and tablets: two arches under the copy */}
          <div className="flex items-end gap-3 lg:hidden" aria-hidden="true">
            <div className="arch h-52 w-1/2 overflow-hidden bg-forest sm:h-64">
              <CoverImage src={covers[0].src} alt="" className="h-full w-full object-cover" priority />
            </div>
            <div className="arch h-64 w-1/2 overflow-hidden bg-forest shadow-2xl shadow-black/40 sm:h-80">
              <CoverImage src={covers[1].src} alt="" className="h-full w-full object-cover" priority />
            </div>
          </div>
        </div>
      </section>

      {/* the search card straddles the hero's bottom edge */}
      <div className="wrap relative z-10 -mt-32 pb-14 md:-mt-36 md:pb-20">
        <Finder types={types} zones={zones.map(z => ({ value: z.zone, label: z.zone }))} bhks={bhks} hasPlots={types.some(t => t.value === 'plot')} />
      </div>
    </>
  )
}
