import Link from 'next/link'
import type { Metadata } from 'next'
import { getCatalog } from '@/lib/catalog'
import {
  PAGE_SIZE, activeChips, applyFilters, buildFacets, filtersToParams, parseFilters, removeChip, sortItems,
} from '@/lib/propertyFilters'
import PropertyCard from '@/components/Properties/PropertyCard'
import CatalogShell from '@/components/Properties/Catalog/CatalogShell'
import Pagination from '@/components/Properties/Catalog/Pagination'

export const metadata: Metadata = {
  title: 'Properties in Bangalore | Bangalore Realtors',
  description: 'Browse apartments, villas and plots across Bangalore. Filter by locality, budget, bedrooms, possession date and builder.',
}

type SP = Record<string, string | string[] | undefined>

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const items = await getCatalog()
  const filters = parseFilters(sp)
  const facets = buildFacets(items, filters)

  const matched = sortItems(applyFilters(items, filters), filters.sort)
  const total = matched.length
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(filters.page, pages)
  const visible = matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const hrefFor = (n: number) => {
    const qs = filtersToParams({ ...filters, page: n }, { keepPage: true }).toString()
    return qs ? `/properties?${qs}` : '/properties'
  }

  // when nothing matches, show which single filter to drop to get results back
  const suggestions = total === 0
    ? activeChips(filters, facets)
        .map(chip => {
          const next = removeChip(filters, chip)
          const n = applyFilters(items, next).length
          const qs = filtersToParams(next).toString()
          return { chip, n, href: qs ? `/properties?${qs}` : '/properties' }
        })
        .filter(s => s.n > 0)
        .sort((a, b) => b.n - a.n)
        .slice(0, 3)
    : []

  const available = items.filter(i => !i.soldOut).length
  const builders = new Set(items.map(i => i.developer).filter(Boolean)).size

  return (
    <main>
      <header className="border-b border-line">
        <div className="wrap pb-8 pt-10 md:pb-10 md:pt-14">
          <h1 className="max-w-3xl font-display text-[clamp(2.25rem,4.4vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.02em] text-ink">
            Projects in Bangalore
          </h1>
          {items.length > 0 && (
            <p className="mt-3 max-w-2xl text-lg text-muted">
              {available.toLocaleString('en-IN')} projects open for booking from {builders} builders. Narrow them down by locality, budget, bedrooms and possession date.
            </p>
          )}
        </div>
      </header>

      <div className="wrap py-8 md:py-10">
        <CatalogShell filters={filters} facets={facets} total={total}>
          {visible.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map((item, i) => <PropertyCard key={item.id} item={item} priority={i < 3} />)}
              </div>
              <Pagination page={page} pages={pages} hrefFor={hrefFor} />
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-line px-6 py-14 text-center">
              <h2 className="font-display text-2xl font-medium text-ink">
                {items.length === 0 ? 'No projects are listed yet' : 'No projects match these filters'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-muted">
                {items.length === 0
                  ? 'New projects are added regularly. Tell us what you need and we will find it for you.'
                  : 'Try removing a filter. If you do not see what you need, tell us and we will search beyond this list.'}
              </p>
              {suggestions.length > 0 && (
                <ul className="mt-6 flex flex-wrap justify-center gap-3">
                  {suggestions.map(s => (
                    <li key={`${s.chip.group}:${s.chip.value}`}>
                      <Link href={s.href} className="inline-flex rounded-lg border border-line bg-surface px-4 py-2.5 text-sm text-ink hover:border-ink">
                        Remove “{s.chip.label}” to see {s.n}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {items.length > 0 && (
                  <Link href="/properties" className="rounded-lg bg-cta px-5 py-3 text-sm font-semibold text-cta-ink hover:bg-cta-hover">Clear all filters</Link>
                )}
                <Link href="/contactus" className="rounded-lg border border-ink px-5 py-3 text-sm font-semibold text-ink hover:bg-ink hover:text-paper">Tell us what you need</Link>
              </div>
            </div>
          )}
        </CatalogShell>
      </div>
    </main>
  )
}
