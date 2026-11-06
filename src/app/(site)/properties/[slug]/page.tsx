import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import CoverImage from '@/components/shared/CoverImage'
import PropertyCard from '@/components/Properties/PropertyCard'
import { getCatalog } from '@/lib/catalog'
import { categoryLabel } from '@/lib/propertyCategories'
import Link from 'next/link'
import { Icon } from '@iconify/react'
import type { Metadata } from 'next'
import type { Property, PropertyUnitPlan } from '@/types/property'
import LeadGate from '@/components/Properties/LeadGate'

export const revalidate = 60

type PageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('properties').select('name, area').eq('slug', slug).single()
  if (!data) return { title: 'Property | Bangalore Realtors' }
  return { title: `${data.name} in ${data.area} | Bangalore Realtors` }
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: property } = await supabase
    .from('properties')
    .select('*, property_images(id, url, sort_order), property_unit_plans(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!property) notFound()

  const p = property as Property & {
    property_images: { id: string; url: string; sort_order: number }[]
    property_unit_plans: PropertyUnitPlan[]
  }

  const images = [...(p.property_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const mainImage = p.cover_image_url || images[0]?.url || '/images/properties/property1/property1.jpg'
  const catalog = await getCatalog()
  const me = catalog.find(c => c.slug === p.slug)
  const similar = me ? catalog.filter(c => c.id !== me.id && !c.soldOut && c.zone === me.zone).slice(0, 3) : []
  const soldOut = /sold\s*out/i.test(p.price_label ?? '')
  const formatPrice = (v: number) => v >= 100 ? `₹${(v / 100).toFixed(1)} Cr` : `₹${v}L`

  const priceText = p.price_min && p.price_max
    ? `${formatPrice(p.price_min)} – ${formatPrice(p.price_max)}`
    : (me?.priceDisplay ?? (soldOut ? 'Sold out' : 'Price on request'))
  const sba = p.carpet_area_min && p.carpet_area_max && p.carpet_area_max > p.carpet_area_min
    ? `${p.carpet_area_min}–${p.carpet_area_max} sq ft` : p.carpet_area_min ? `${p.carpet_area_min} sq ft` : null
  const statusColor = p.possession_status === 'Ready to Move' ? 'text-ok' : p.possession_status === 'New Launch' ? 'text-info' : 'text-warn'
  const thumbs = images.filter(i => i.url !== mainImage).slice(0, 4)
  const H2 = 'font-display text-2xl font-medium tracking-[-0.01em] text-ink'

  const overview = [
    { label: 'Type', value: categoryLabel(p.category) },
    { label: 'Land parcel', value: p.land_parcel },
    { label: 'Towers', value: p.towers },
    { label: 'Floors', value: p.floors },
    { label: 'Super built-up area', value: sba },
    { label: 'Target possession', value: p.target_possession },
    { label: 'RERA possession', value: p.rera_possession },
    { label: 'RERA number', value: p.rera_number },
    { label: 'Litigation', value: p.litigation ? 'Yes' : 'None' },
  ].filter(i => i.value)

  return (
    <LeadGate propertySlug={p.slug} propertyName={p.name}>
      <main className="pb-8">
        <div className="wrap pt-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <Link href="/" className="hover:text-ink">Home</Link><span aria-hidden="true">/</span>
            <Link href="/properties" className="hover:text-ink">Properties</Link><span aria-hidden="true">/</span>
            <span className="text-ink" aria-current="page">{p.name}</span>
          </nav>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div className="min-w-0 max-w-3xl">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
                {soldOut ? <span className="rounded-full bg-ink px-3 py-1 text-paper">Sold out</span>
                  : p.possession_status && <span className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 ${statusColor}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{p.possession_status}</span>}
                {p.is_featured && <span className="rounded-full bg-gold-soft px-3 py-1 text-[#14201c]">Featured</span>}
              </div>
              <h1 className="font-display text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.02em] text-ink">{p.name}</h1>
              {p.developer && !/^not\s+(listed|specified)/i.test(p.developer) && <p className="mt-3 text-lg text-muted">By {p.developer}</p>}
              <p className="mt-1 flex items-start gap-1.5 text-muted"><Icon icon="ph:map-pin" className="mt-1 shrink-0 text-gold-text" aria-hidden="true" />{p.location}</p>
            </div>
            <div className="md:text-right">
              <p className="font-display text-4xl font-medium tracking-[-0.02em] text-ink md:text-5xl">{priceText}</p>
              {p.configuration?.length > 0 && <p className="mt-1 text-muted">{p.configuration.join(', ')}</p>}
            </div>
          </div>

          <div className={`mt-8 grid gap-3 ${thumbs.length > 0 ? 'md:grid-cols-4 md:grid-rows-2' : ''}`}>
            <div className={`relative aspect-[16/10] overflow-hidden rounded-xl bg-sunk ${thumbs.length > 0 ? 'md:col-span-3 md:row-span-2 md:aspect-auto md:min-h-[26rem]' : 'md:aspect-[21/9]'}`}>
              <CoverImage src={mainImage} alt={p.name} priority className="h-full w-full object-cover" />
            </div>
            {thumbs.slice(0, 2).map((img, i) => (
              <div key={img.id} className="relative hidden aspect-[4/3] overflow-hidden rounded-xl bg-sunk md:block">
                <CoverImage src={img.url} alt={`${p.name}, photo ${i + 2}`} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </div>

        <div className="wrap mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-16">
          <div className="flex min-w-0 flex-col gap-12">
            <section aria-labelledby="ov">
              <h2 id="ov" className={H2}>Project overview</h2>
              <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-ink pt-6 md:grid-cols-3">
                {overview.map(i => (
                  <div key={i.label}>
                    <dt className="text-sm text-muted">{i.label}</dt>
                    <dd className="mt-1 break-words font-medium text-ink">{i.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {p.description && (
              <section aria-labelledby="ab">
                <h2 id="ab" className={H2}>About {p.name}</h2>
                <p className="mt-4 max-w-prose whitespace-pre-line text-[1.0625rem] leading-relaxed text-muted">{p.description}</p>
              </section>
            )}

            {(p.pros?.length > 0 || p.cons?.length > 0) && (
              <section aria-labelledby="pc">
                <h2 id="pc" className={H2}>Our view: pros and cons</h2>
                <div className="mt-5 grid gap-8 border-t border-ink pt-6 md:grid-cols-2">
                  {p.pros?.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-ok">Pros</h3>
                      <ul className="mt-3 space-y-2.5">{p.pros.map((x, i) => <li key={i} className="flex gap-2.5 text-[0.9375rem] text-ink"><Icon icon="ph:check-circle-fill" className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />{x}</li>)}</ul>
                    </div>
                  )}
                  {p.cons?.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-warn">Cons</h3>
                      <ul className="mt-3 space-y-2.5">{p.cons.map((x, i) => <li key={i} className="flex gap-2.5 text-[0.9375rem] text-ink"><Icon icon="ph:warning-circle-fill" className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />{x}</li>)}</ul>
                    </div>
                  )}
                </div>
              </section>
            )}

            {p.property_unit_plans?.length > 0 && (
              <section aria-labelledby="up">
                <h2 id="up" className={H2}>Pricing and unit plans</h2>
                <div className="mt-5 overflow-x-auto border-t border-ink">
                  <table className="w-full min-w-[28rem] text-left">
                    <thead><tr className="text-sm text-muted">{['Type', 'Area', 'Price'].map(h => <th key={h} className="py-3 pr-4 font-medium">{h}</th>)}</tr></thead>
                    <tbody>
                      {[...p.property_unit_plans].sort((a, b) => a.sort_order - b.sort_order).map(plan => (
                        <tr key={plan.id} className="border-t border-line">
                          <td className="py-4 pr-4 font-semibold text-ink">{plan.bhk_type}</td>
                          <td className="py-4 pr-4 text-muted">{plan.carpet_area_min && plan.carpet_area_max ? `${plan.carpet_area_min} – ${plan.carpet_area_max} sq ft` : plan.carpet_area_min ? `${plan.carpet_area_min} sq ft` : '—'}</td>
                          <td className="py-4 font-display text-lg text-ink">{plan.price_min && plan.price_max ? `${formatPrice(plan.price_min)} – ${formatPrice(plan.price_max)}` : plan.price_min ? `${formatPrice(plan.price_min)} onwards` : 'On request'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {(p.amenities_internal?.length > 0 || p.amenities_external?.length > 0) && (
              <section aria-labelledby="am">
                <h2 id="am" className={H2}>Amenities</h2>
                <div className="mt-5 space-y-6 border-t border-ink pt-6">
                  {p.amenities_internal?.length > 0 && (
                    <div><h3 className="mb-3 text-sm font-semibold text-muted">Inside the project</h3>
                      <ul className="flex flex-wrap gap-2">{p.amenities_internal.map((a, i) => <li key={i} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink">{a}</li>)}</ul></div>
                  )}
                  {p.amenities_external?.length > 0 && (
                    <div><h3 className="mb-3 text-sm font-semibold text-muted">Nearby</h3>
                      <ul className="flex flex-wrap gap-2">{p.amenities_external.map((a, i) => <li key={i} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink">{a}</li>)}</ul></div>
                  )}
                </div>
              </section>
            )}

            {p.location_highlights?.length > 0 && (
              <section aria-labelledby="lh">
                <h2 id="lh" className={H2}>Location highlights</h2>
                <ul className="mt-5 grid gap-x-8 border-t border-ink sm:grid-cols-2">
                  {p.location_highlights.map((h, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-4 border-b border-line py-3 text-ink">
                      <span>{h.place}</span>{h.distance && <span className="shrink-0 font-semibold text-gold-text">{h.distance}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {p.map_embed_url && (
              <section aria-labelledby="mp">
                <h2 id="mp" className={H2}>Location on map</h2>
                <div className="mt-5 overflow-hidden rounded-xl border border-line">
                  <iframe src={p.map_embed_url} width="100%" height="400" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title={`${p.name} location map`} />
                </div>
              </section>
            )}

            {p.video_urls?.length > 0 && (
              <section aria-labelledby="vd">
                <h2 id="vd" className={H2}>Videos</h2>
                <div className="mt-5 flex flex-col gap-4">
                  {p.video_urls.map((url, i) => {
                    const videoId = url.match(/(?:v=|youtu\.be\/)([^&\s]+)/)?.[1]
                    if (!videoId) return null
                    return (
                      <div key={i} className="aspect-video overflow-hidden rounded-xl">
                        <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${videoId}`} title={`Video ${i + 1}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="h-full w-full" />
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {p.banks_approved?.length > 0 && (
              <section aria-labelledby="bk">
                <h2 id="bk" className={H2}>Approved banks</h2>
                <ul className="mt-5 flex flex-wrap gap-2 border-t border-ink pt-6">{p.banks_approved.map((b, i) => <li key={i} className="rounded-lg border border-line bg-surface px-4 py-2 text-sm text-ink">{b}</li>)}</ul>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Enquire about this project">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-lift">
              <h2 className="font-display text-2xl font-medium text-ink">{soldOut ? 'Looking for something similar?' : 'Interested in this project?'}</h2>
              <p className="mt-2 text-[0.9375rem] text-muted">{soldOut ? 'This project is sold out. We can suggest open projects nearby.' : 'Get current pricing, the brochure and a site visit.'}</p>
              <Link href={`/contactus?property=${encodeURIComponent(p.name)}`} className="mt-5 block rounded-lg bg-cta px-5 py-3.5 text-center font-semibold text-cta-ink transition-colors hover:bg-cta-hover">Enquire now</Link>
              <a href="tel:+918296383275" className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-ink px-5 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper">
                <Icon icon="ph:phone" aria-hidden="true" /> Call +91 82963 83275
              </a>
              {p.brochure_drive_url && (
                <a href={p.brochure_drive_url} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold text-link underline underline-offset-4">
                  <Icon icon="ph:file-pdf" aria-hidden="true" /> Download brochure
                </a>
              )}
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section aria-labelledby="sim" className="wrap mt-20">
            <h2 id="sim" className="font-display text-3xl font-medium tracking-[-0.01em] text-ink">Open projects in {me?.zone}</h2>
            <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {similar.map(item => <PropertyCard key={item.id} item={item} />)}
            </div>
          </section>
        )}
      </main>
    </LeadGate>
  )
}
