import Link from 'next/link'
import CoverImage from '@/components/shared/CoverImage'
import { categoryLabel } from '@/lib/propertyCategories'
import type { CatalogItem } from '@/lib/propertyFilters'

const nf = new Intl.NumberFormat('en-IN')

/** ["2 BHK","3 BHK","4 BHK"] -> "2, 3, 4 BHK" ; plots and mixed lists are shortened to three entries */
function compactConfig(config: string[]): string {
  if (!config.length) return ''
  if (config.every(c => /^\d+(\.\d+)?\s*BHKs?$/i.test(c))) {
    const nums = config.map(c => c.replace(/\s*BHKs?/i, ''))
    return `${nums.join(', ')} BHK`
  }
  const shown = config.slice(0, 3).join(', ')
  return config.length > 3 ? `${shown} +${config.length - 3}` : shown
}

function sizeText(min: number | null, max: number | null): string | null {
  if (!min) return null
  return max && max > min ? `${nf.format(min)}–${nf.format(max)} sq ft` : `${nf.format(min)} sq ft`
}

const STATUS_STYLE: Record<string, string> = {
  'Ready to Move': 'text-ok',
  'Under Construction': 'text-warn',
  'New Launch': 'text-info',
}

export default function PropertyCard({ item, priority = false }: { item: CatalogItem; priority?: boolean }) {
  const size = sizeText(item.sizeMin, item.sizeMax)
  const facts = [size, item.possessionText && item.status !== 'Ready to Move' ? `Possession ${item.possessionText}` : item.possessionText, item.landParcel].filter(Boolean) as string[]
  const config = compactConfig(item.config)

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-gold focus-within:border-gold">
      <div className="relative aspect-[4/3] overflow-hidden bg-sunk">
        <CoverImage
          src={item.cover}
          alt={`${item.name}, ${item.shortLocation}`}
          priority={priority}
          sizes="(min-width:1280px) 400px, (min-width:768px) 45vw, 100vw"
          className={`h-full w-full object-cover ${item.soldOut ? 'grayscale opacity-80' : ''}`}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {item.soldOut ? (
            <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-paper">Sold out</span>
          ) : item.status ? (
            <span className={`inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-2.5 py-1 text-xs font-semibold backdrop-blur ${STATUS_STYLE[item.status] ?? 'text-ink'}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
              {item.status === 'Ready to Move' ? 'Ready to move' : item.status}
            </span>
          ) : null}
          {item.featured && !item.soldOut && (
            <span className="rounded-full bg-gold-soft px-2.5 py-1 text-xs font-semibold text-[#14201c]">Featured</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[1.375rem] font-medium leading-tight tracking-[-0.01em] text-ink">
          <Link href={`/properties/${item.slug}`} className="line-clamp-2 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {item.name}
          </Link>
        </h3>
        {item.developer && <p className="mt-1.5 truncate text-sm font-medium text-ink/80">{item.developer}</p>}
        <p className={`truncate text-sm text-muted ${item.developer ? '' : 'mt-1.5'}`}>{item.shortLocation || item.zone}</p>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <p className={`whitespace-nowrap font-display text-2xl font-medium leading-none tracking-[-0.01em] ${item.priceDisplay && !item.soldOut ? 'text-ink' : 'text-muted'}`}>
            {item.priceDisplay ?? (item.soldOut ? 'Sold out' : 'Price on request')}
          </p>
          {config && <p className="shrink-0 text-sm font-medium text-ink">{config}</p>}
        </div>

        <div className="mt-auto pt-4">
          {facts.length > 0 && (
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[0.8125rem] text-muted">
              {facts.map(t => <li key={t}>{t}</li>)}
            </ul>
          )}
          {facts.length === 0 && <p className="border-t border-line pt-3 text-[0.8125rem] text-muted">{categoryLabel(item.category)}</p>}
        </div>
      </div>
    </article>
  )
}
