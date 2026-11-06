import Link from 'next/link'
import { getCatalog } from '@/lib/catalog'
import { BHK_OPTIONS, summariseZones } from '@/lib/propertyFilters'
import { categoryLabel } from '@/lib/propertyCategories'
import CoverImage from '@/components/shared/CoverImage'
import Finder from './Finder'

const FALLBACK = [
  '/images/featuredproperty/image-2.jpg',
  '/images/featuredproperty/image-1.jpg',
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
    <section className="overflow-hidden pb-16 pt-10 md:pb-24 md:pt-16">
      <div className="wrap grid items-center gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div>
          <h1 className="font-display text-balance text-[clamp(2.5rem,4.6vw,4.25rem)] font-medium leading-[1.04] tracking-[-0.025em] text-ink">
            Find the right home in Bangalore, with advisors who work for you.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            {open.length > 0
              ? `Browse ${open.length.toLocaleString('en-IN')} projects from ${builders} builders. Filter by locality, budget and possession date, then talk to us before you visit.`
              : 'Browse new and ready projects across Bangalore, then talk to us before you visit.'}
          </p>

          <div className="mt-9 max-w-2xl">
            <Finder types={types} zones={zones.map(z => ({ value: z.zone, label: z.zone }))} bhks={bhks} hasPlots={types.some(t => t.value === 'plot')} />
          </div>

          {zones.length > 0 && (
            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
              Popular:
              {zones.slice(0, 4).map(z => (
                <Link key={z.zone} href={`/properties?zone=${encodeURIComponent(z.zone)}`} className="font-medium text-ink underline decoration-gold decoration-2 underline-offset-4 hover:text-link">
                  {z.zone}
                </Link>
              ))}
            </p>
          )}
        </div>

        {/* arch-topped photos: the page's one signature shape */}
        <div className="relative hidden h-[34rem] lg:block" aria-hidden={covers.every(c => !c.slug) ? true : undefined}>
          <div className="arch arch-rise absolute bottom-0 left-0 h-[24rem] w-[44%] overflow-hidden bg-sunk" style={{ animationDelay: '0.05s' }}>
            <CoverImage src={covers[0].src} alt="" className="h-full w-full object-cover" priority />
          </div>
          <div className="arch arch-rise absolute left-[28%] top-0 h-[30rem] w-[44%] overflow-hidden bg-sunk shadow-lift" style={{ animationDelay: '0.2s' }}>
            <CoverImage src={covers[1].src} alt="" className="h-full w-full object-cover" priority />
          </div>
          <div className="arch arch-rise absolute bottom-6 right-0 h-[21rem] w-[40%] overflow-hidden bg-sunk" style={{ animationDelay: '0.35s' }}>
            <CoverImage src={covers[2].src} alt="" className="h-full w-full object-cover" />
          </div>
          {/* the logo's gold swoosh */}
          <svg className="absolute -bottom-2 left-[-4%] w-[108%]" viewBox="0 0 600 40" fill="none" aria-hidden="true">
            <path d="M0 34 C150 4 450 4 600 34" stroke="var(--gold)" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </section>
  )
}
