import Link from 'next/link'
import { getCatalog } from '@/lib/catalog'
import { formatLakhs, summariseZones } from '@/lib/propertyFilters'

// Short buyer-facing notes for the localities we write about; others get a line built from live data.
const NOTES: Record<string, string> = {
  'Sarjapur Road': 'The fastest-growing residential corridor, with new launches from major builders and villa communities.',
  'Whitefield': 'The IT hub: gated communities near global tech campuses and metro connectivity.',
  'Hebbal & Yelahanka': 'Lakeside north Bangalore with airport access and a rising skyline of towers.',
  'Electronic City & Hosur Road': 'Affordable homes beside India’s largest tech park, linked by the elevated expressway.',
  'Devanahalli & Airport Road': 'The airport and aerospace zone: strong appreciation and growing infrastructure.',
  'Central & South Bangalore': 'Koramangala, HSR, JP Nagar and other established neighbourhoods close to everything.',
  'Hennur & Thanisandra': 'Well-connected north-east pockets between the ORR and the airport road.',
  'Kanakapura Road': 'Green, quieter south Bangalore with metro access and plotted developments.',
}

export default async function LocationsSection() {
  const zones = summariseZones(await getCatalog()).filter(z => z.zone !== 'Other areas').slice(0, 8)
  if (zones.length === 0) return null

  return (
    <section aria-labelledby="loc-heading" className="border-t border-line bg-surface py-20 md:py-28">
      <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="loc-heading" className="font-display text-[clamp(1.875rem,3.4vw,2.875rem)] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
            Where Bangalore is building
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            Live counts of projects open for booking in each locality, with the lowest starting price.
          </p>
          <Link href="/properties" className="mt-6 inline-flex rounded-lg border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper">
            See every locality
          </Link>
        </div>

        <ul className="border-t border-ink">
          {zones.map(z => (
            <li key={z.zone} className="border-b border-line">
              <Link
                href={`/properties?zone=${encodeURIComponent(z.zone)}&hideSold=1`}
                className="grid items-baseline gap-x-6 gap-y-1 py-6 transition-colors hover:bg-sunk sm:grid-cols-[minmax(0,1fr)_auto] sm:px-3"
              >
                <div className="min-w-0">
                  <h3 className="font-display text-2xl font-medium tracking-[-0.01em] text-ink">{z.zone}</h3>
                  <p className="mt-1 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
                    {NOTES[z.zone] ?? `${z.builders} builders have projects open here.`}
                  </p>
                </div>
                <div className="mt-2 sm:mt-0 sm:text-right">
                  <p className="font-display text-xl text-ink tabular-nums">{z.count} projects</p>
                  {z.fromL !== null && <p className="text-sm text-muted">from {formatLakhs(z.fromL)}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
