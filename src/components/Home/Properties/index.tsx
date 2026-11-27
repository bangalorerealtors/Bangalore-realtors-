import Link from 'next/link'
import { getCatalog } from '@/lib/catalog'
import PropertyCard from '@/components/Properties/PropertyCard'

export default async function Properties() {
  const items = await getCatalog()
  // newest projects still open for booking (sold-out ones are skipped)
  const open = items.filter(i => !i.soldOut && i.status !== 'Ready to Move')
  const picks = [...open.filter(i => i.featured), ...open.filter(i => !i.featured)].slice(0, 6)
  if (picks.length === 0) return null

  return (
    <section aria-labelledby="new-heading" className="pb-20 md:pb-28">
      <div className="wrap">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 id="new-heading" className="font-display text-[clamp(1.875rem,3.4vw,2.875rem)] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
              New launches worth a look
            </h2>
            <p className="mt-3 text-lg text-muted">Recent projects chosen for location, builder track record and long-term value.</p>
          </div>
          <Link href="/properties?hideSold=1" className="text-[0.9375rem] font-semibold text-link underline decoration-gold decoration-2 underline-offset-[6px]">
            View all open projects
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {picks.map(item => <PropertyCard key={item.id} item={item} />)}
        </div>
      </div>
    </section>
  )
}
