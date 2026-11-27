// Everything the properties page needs to filter, count and sort the catalogue.
// Pure module (no React / Supabase) so it can be used on the server and unit tested.
import { getZone, shortLocation, OTHER_ZONE } from './localities'
import { PROPERTY_CATEGORIES, categoryLabel } from './propertyCategories'

// ───────────────────────── types ─────────────────────────

export type CatalogItem = {
  id: string
  slug: string
  name: string
  developer: string
  location: string
  shortLocation: string
  zone: string
  city: string
  category: string
  cover: string | null
  priceDisplay: string | null
  priceMinL: number | null // lakhs
  priceMaxL: number | null // lakhs
  soldOut: boolean
  config: string[]
  bhks: string[] // normalised: '1' | '2' | '3' | '4' | '5+' | 'studio'
  sizeMin: number | null
  sizeMax: number | null
  status: string | null // 'Ready to Move' | 'Under Construction' | 'New Launch'
  possessionText: string | null
  possessionYear: number | null
  landParcel: string | null
  towers: string | null
  floors: string | null
  featured: boolean
  createdAt: string
}

export type RawProperty = {
  id: string
  slug: string
  name: string
  developer: string | null
  location: string | null
  area: string | null
  city: string | null
  category: string | null
  cover_image_url: string | null
  price_label: string | null
  price_min: number | null
  price_max: number | null
  configuration: string[] | null
  carpet_area_min: number | null
  carpet_area_max: number | null
  possession_status: string | null
  target_possession: string | null
  land_parcel: string | null
  towers: string | null
  floors: string | null
  is_featured: boolean | null
  created_at: string
}

export type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'newest' | 'possession'

export type Filters = {
  q: string
  area: string
  category: string[]
  zone: string[]
  bhk: string[]
  budget: string[]
  status: string[]
  by: string
  size: string[]
  builder: string[]
  hideSold: boolean
  sort: SortKey
  page: number
}

export type FacetOption = { value: string; label: string; count: number }
export type Facets = {
  category: FacetOption[]
  zone: FacetOption[]
  bhk: FacetOption[]
  budget: FacetOption[]
  status: FacetOption[]
  by: FacetOption[]
  size: FacetOption[]
  builder: FacetOption[]
  soldOutCount: number
}

export type FacetGroup = 'category' | 'zone' | 'bhk' | 'budget' | 'status' | 'by' | 'size' | 'builder' | 'hideSold'

export const PAGE_SIZE = 24

/**
 * Whether sold-out projects are hidden until the visitor chooses to show them.
 * false = show everything, with sold-out projects sorted to the bottom and a one-click "Hide sold out" toggle.
 * true  = hide them by default (the homepage already does this).
 */
export const HIDE_SOLD_OUT_BY_DEFAULT = false

// ───────────────────────── buckets ─────────────────────────

/** Budget buckets in lakhs. Half-open [lo, hi). */
export const BUDGET_BUCKETS = [
  { value: 'u50', label: 'Under ₹50 L', lo: 0, hi: 50 },
  { value: '50-100', label: '₹50 L – 1 Cr', lo: 50, hi: 100 },
  { value: '100-150', label: '₹1 – 1.5 Cr', lo: 100, hi: 150 },
  { value: '150-200', label: '₹1.5 – 2 Cr', lo: 150, hi: 200 },
  { value: '200-300', label: '₹2 – 3 Cr', lo: 200, hi: 300 },
  { value: '300-500', label: '₹3 – 5 Cr', lo: 300, hi: 500 },
  { value: '500+', label: 'Above ₹5 Cr', lo: 500, hi: Infinity },
] as const

/** Super built-up area buckets in sq ft. Closed [lo, hi]. */
export const SIZE_BUCKETS = [
  { value: 'u1000', label: 'Under 1,000', lo: 0, hi: 999 },
  { value: '1000-1500', label: '1,000 – 1,500', lo: 1000, hi: 1500 },
  { value: '1500-2000', label: '1,500 – 2,000', lo: 1500, hi: 2000 },
  { value: '2000-3000', label: '2,000 – 3,000', lo: 2000, hi: 3000 },
  { value: '3000+', label: '3,000 and above', lo: 3000, hi: Infinity },
] as const

export const POSSESSION_BY = [
  { value: '2027', label: 'By 2027', year: 2027 },
  { value: '2028', label: 'By 2028', year: 2028 },
  { value: '2029', label: 'By 2029', year: 2029 },
] as const

const STATUS_OPTIONS = [
  { value: 'ready-to-move', label: 'Ready to move', db: 'Ready to Move' },
  { value: 'under-construction', label: 'Under construction', db: 'Under Construction' },
  { value: 'new-launch', label: 'New launch', db: 'New Launch' },
] as const

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'possession', label: 'Possession: earliest' },
  { value: 'newest', label: 'Newest first' },
]

export const BHK_OPTIONS = [
  { value: 'studio', label: 'Studio' },
  { value: '1', label: '1 BHK' },
  { value: '2', label: '2 BHK' },
  { value: '3', label: '3 BHK' },
  { value: '4', label: '4 BHK' },
  { value: '5+', label: '5+ BHK' },
] as const

// ───────────────────────── parsing property data ─────────────────────────

const UNIT_L = (u: string | undefined) => (u && /^c/i.test(u) ? 100 : 1) // Cr -> 100 lakh, L / Lac / Lakh -> 1

/** Reads lakhs out of "₹1.01 Cr to ₹1.51 Cr", "₹55 L", "₹73 L to ₹5.65 Cr (Sold out)". */
export function parsePriceLakhs(label: string | null | undefined): { min: number | null; max: number | null } {
  if (!label) return { min: null, max: null }
  const clean = label.replace(/sold\s*out/gi, ' ')
  const found = [...clean.matchAll(/([\d]+(?:[.,]\d+)?)\s*(cr(?:ore)?s?|l(?:ac|akh)?s?)?\b/gi)]
    .map(m => ({ n: parseFloat(m[1].replace(/,/g, '')), unit: m[2] as string | undefined }))
    .filter(x => Number.isFinite(x.n))
  if (!found.length) return { min: null, max: null }
  // "₹1.2 to 1.5 Cr": a number with no unit takes the unit of the next number that has one
  for (let i = found.length - 1; i >= 0; i--) {
    if (!found[i].unit) found[i].unit = found.slice(i + 1).find(x => x.unit)?.unit
  }
  const values = found.filter(x => x.unit).map(x => x.n * UNIT_L(x.unit))
  if (!values.length) return { min: null, max: null }
  return { min: Math.min(...values), max: Math.max(...values) }
}

/** "₹1.01 Cr to ₹1.51 Cr" -> "₹1.01 – 1.51 Cr"; strips "(Sold out)". null when there is no price. */
export function formatPriceLabel(label: string | null | undefined): string | null {
  if (!label) return null
  let s = label.replace(/\s*\(?\s*sold\s*out\s*\)?/gi, '').replace(/\s+/g, ' ').trim()
  if (!s || /^(check current price|price on request)$/i.test(s)) return null
  s = s.replace(/\s+to\s+/i, ' – ')
  const m = s.match(/^₹\s?([\d.,]+)\s*(Cr|L)\s*–\s*₹\s?([\d.,]+)\s*(Cr|L)$/i)
  if (m && m[2].toLowerCase() === m[4].toLowerCase()) return `₹${m[1]} – ${m[3]} ${m[2]}`
  return s
}

function bhkKeys(config: string[]): string[] {
  const out = new Set<string>()
  for (const c of config) {
    if (/studio/i.test(c)) out.add('studio')
    const m = c.match(/(\d+(?:\.\d+)?)\s*bhk/i)
    if (m) {
      const n = Math.floor(parseFloat(m[1]))
      out.add(n >= 5 ? '5+' : String(Math.max(1, n)))
    }
  }
  return [...out]
}

const MONTH = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i

function possessionDisplay(status: string | null, target: string | null): string | null {
  if (status === 'Ready to Move') return 'Ready to move'
  if (!target) return null
  const year = target.match(/\b(20\d{2})\b/)?.[1]
  if (!year) return target.replace(/\s*onwards/i, '').trim() || null
  const mon = target.match(MONTH)?.[1]
  return mon ? `${mon.charAt(0).toUpperCase()}${mon.slice(1, 3).toLowerCase()} ${year}` : year
}

/** "Not listed" / "Not specified" placeholders from the import mean there is no builder name. */
function cleanDeveloper(raw: string | null): string {
  const d = (raw ?? '').replace(/&amp;/gi, '&').trim()
  return /^(not\s+(listed|specified|available)|n\/?a|none|-+)$/i.test(d) ? '' : d
}

export function toCatalogItem(r: RawProperty): CatalogItem {
  const config = r.configuration ?? []
  const price = parsePriceLakhs(r.price_label)
  // numeric columns are stored in lakhs (the detail page formats them that way); fall back to the label
  const priceMinL = r.price_min ?? price.min
  const priceMaxL = r.price_max ?? price.max ?? priceMinL
  const loc = (r.location ?? r.area ?? '').replace(/&amp;/gi, '&')
  const year = r.target_possession?.match(/\b(20\d{2})\b/)?.[1]
  const sizeMin = r.carpet_area_min
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    developer: cleanDeveloper(r.developer),
    location: loc,
    shortLocation: shortLocation(loc),
    zone: getZone(r.area ?? r.location, r.city),
    city: r.city ?? 'Bangalore',
    category: r.category ?? 'apartment',
    cover: r.cover_image_url,
    priceDisplay: formatPriceLabel(r.price_label),
    priceMinL: priceMinL ?? null,
    priceMaxL: priceMaxL ?? null,
    soldOut: /sold\s*out/i.test(r.price_label ?? ''),
    config,
    bhks: bhkKeys(config),
    sizeMin: sizeMin ?? null,
    sizeMax: r.carpet_area_max ?? sizeMin ?? null,
    status: r.possession_status,
    possessionText: possessionDisplay(r.possession_status, r.target_possession),
    possessionYear: year ? Number(year) : null,
    landParcel: r.land_parcel,
    towers: r.towers,
    floors: r.floors,
    featured: !!r.is_featured,
    createdAt: r.created_at,
  }
}

// ───────────────────────── builders ─────────────────────────

// The data has the same builder spelled several ways ("SOBHA Limited" / "Sobha Developers",
// "Prestige Constructions" / "Prestige Group"). Group by the distinctive part of the name.
const GENERIC_WORDS =
  /\b(limited|ltd|pvt|private|llp|inc|constructions?|construction|group|developers?|developments?|properties|property|realty|real estate|projects?|homes?|housing|enterprises?|builders?|infra(?:structure)?|lifespaces?|estates?|the|and|co)\b/g

export function builderKey(name: string): string {
  const k = name.toLowerCase().replace(/&/g, ' ').replace(/\(.*?\)/g, ' ').replace(GENERIC_WORDS, ' ').replace(/[^a-z0-9]+/g, '')
  return k || name.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

/** Rewrites every item's developer to the most common spelling in its group. */
export function canonicalizeBuilders(items: CatalogItem[]): CatalogItem[] {
  const spellings = new Map<string, Map<string, number>>()
  for (const it of items) {
    const k = builderKey(it.developer)
    const m = spellings.get(k) ?? new Map<string, number>()
    m.set(it.developer, (m.get(it.developer) ?? 0) + 1)
    spellings.set(k, m)
  }
  const canon = new Map<string, string>()
  for (const [k, m] of spellings) {
    canon.set(k, [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0])
  }
  return items.map(it => ({ ...it, developer: canon.get(builderKey(it.developer)) ?? it.developer }))
}

// ───────────────────────── URL <-> filters ─────────────────────────

type SP = Record<string, string | string[] | undefined>
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v.join(',') : v ?? '').split(',').map(s => s.trim()).filter(Boolean)

export function parseFilters(sp: SP): Filters {
  const bhk: string[] = []
  for (const raw of list(sp.bhk)) {
    // accepts new keys ('3', '5+') and the homepage's old values ('3 BHK', '4+ BHK')
    if (/studio/i.test(raw)) { bhk.push('studio'); continue }
    const m = raw.match(/^(\d)(\+)?/)
    if (!m) continue
    const n = Number(m[1])
    if (m[2] || n >= 5) { if (n <= 4) bhk.push(String(n)); bhk.push('5+') } else bhk.push(String(n))
  }
  const sort = first(sp.sort) as SortKey
  const page = parseInt(first(sp.page), 10)
  return {
    q: first(sp.q).trim(),
    area: first(sp.area).trim(),
    category: list(sp.category).filter(c => c !== 'all'),
    zone: list(sp.zone),
    bhk: [...new Set(bhk)],
    budget: list(sp.budget).filter(b => BUDGET_BUCKETS.some(x => x.value === b)),
    status: list(sp.status).filter(s => STATUS_OPTIONS.some(x => x.value === s)),
    by: POSSESSION_BY.some(x => x.value === first(sp.by)) ? first(sp.by) : '',
    size: list(sp.size).filter(s => SIZE_BUCKETS.some(x => x.value === s)),
    builder: list(sp.builder),
    hideSold: first(sp.hideSold) === '1' ? true : first(sp.hideSold) === '0' ? false : HIDE_SOLD_OUT_BY_DEFAULT,
    sort: SORT_OPTIONS.some(o => o.value === sort) ? sort : 'recommended',
    page: Number.isFinite(page) && page > 0 ? page : 1,
  }
}

export function filtersToParams(f: Filters, opts: { keepPage?: boolean } = {}): URLSearchParams {
  const p = new URLSearchParams()
  if (f.q) p.set('q', f.q)
  if (f.area) p.set('area', f.area)
  if (f.category.length) p.set('category', f.category.join(','))
  if (f.zone.length) p.set('zone', f.zone.join(','))
  if (f.bhk.length) p.set('bhk', f.bhk.join(','))
  if (f.budget.length) p.set('budget', f.budget.join(','))
  if (f.status.length) p.set('status', f.status.join(','))
  if (f.by) p.set('by', f.by)
  if (f.size.length) p.set('size', f.size.join(','))
  if (f.builder.length) p.set('builder', f.builder.join(','))
  if (f.hideSold !== HIDE_SOLD_OUT_BY_DEFAULT) p.set('hideSold', f.hideSold ? '1' : '0')
  if (f.sort !== 'recommended') p.set('sort', f.sort)
  if (opts.keepPage && f.page > 1) p.set('page', String(f.page))
  return p
}

export const EMPTY_FILTERS: Filters = parseFilters({})

export function hasActiveFilters(f: Filters): boolean {
  return !!(f.q || f.area || f.category.length || f.zone.length || f.bhk.length || f.budget.length ||
    f.status.length || f.by || f.size.length || f.builder.length || f.hideSold !== HIDE_SOLD_OUT_BY_DEFAULT)
}

// ───────────────────────── filtering ─────────────────────────

const overlaps = (lo: number | null, hi: number | null, bLo: number, bHi: number, halfOpen: boolean) => {
  if (lo === null) return false
  const top = hi ?? lo
  return halfOpen ? top >= bLo && lo < bHi : top >= bLo && lo <= bHi
}

function matchesGroup(it: CatalogItem, f: Filters, g: FacetGroup): boolean {
  switch (g) {
    case 'category': return !f.category.length || f.category.includes(it.category)
    case 'zone': return !f.zone.length || f.zone.includes(it.zone)
    case 'bhk': return !f.bhk.length || f.bhk.some(b => it.bhks.includes(b))
    case 'budget':
      return !f.budget.length || f.budget.some(v => {
        const b = BUDGET_BUCKETS.find(x => x.value === v)!
        return overlaps(it.priceMinL, it.priceMaxL, b.lo, b.hi, true)
      })
    case 'status': {
      if (!f.status.length) return true
      return f.status.some(v => STATUS_OPTIONS.find(x => x.value === v)?.db === it.status)
    }
    case 'by': {
      if (!f.by) return true
      if (it.status === 'Ready to Move') return true
      return it.possessionYear !== null && it.possessionYear <= Number(f.by)
    }
    case 'size':
      return !f.size.length || f.size.some(v => {
        const b = SIZE_BUCKETS.find(x => x.value === v)!
        return overlaps(it.sizeMin, it.sizeMax, b.lo, b.hi, false)
      })
    case 'builder': return !f.builder.length || f.builder.includes(it.developer)
    case 'hideSold': return !f.hideSold || !it.soldOut
  }
}

const GROUPS: FacetGroup[] = ['category', 'zone', 'bhk', 'budget', 'status', 'by', 'size', 'builder', 'hideSold']

function matchesText(it: CatalogItem, f: Filters): boolean {
  if (f.q) {
    const hay = `${it.name} ${it.developer} ${it.location} ${it.zone}`.toLowerCase()
    if (!f.q.toLowerCase().split(/\s+/).every(t => hay.includes(t))) return false
  }
  if (f.area) {
    const a = f.area.toLowerCase()
    if (!`${it.location} ${it.zone}`.toLowerCase().includes(a)) return false
  }
  return true
}

/** Applies every filter except the `skip` group (used to count facet options). */
export function applyFilters(items: CatalogItem[], f: Filters, skip?: FacetGroup): CatalogItem[] {
  return items.filter(it => matchesText(it, f) && GROUPS.every(g => g === skip || matchesGroup(it, f, g)))
}

// ───────────────────────── sorting ─────────────────────────

const byDateDesc = (a: CatalogItem, b: CatalogItem) => b.createdAt.localeCompare(a.createdAt)
const nullsLast = (a: number | null, b: number | null, dir: 1 | -1) =>
  a === null && b === null ? 0 : a === null ? 1 : b === null ? -1 : (a - b) * dir

export function sortItems(items: CatalogItem[], sort: SortKey): CatalogItem[] {
  const out = [...items]
  switch (sort) {
    case 'price-asc': return out.sort((a, b) => nullsLast(a.priceMinL, b.priceMinL, 1) || byDateDesc(a, b))
    case 'price-desc': return out.sort((a, b) => nullsLast(a.priceMaxL, b.priceMaxL, -1) || byDateDesc(a, b))
    case 'newest': return out.sort(byDateDesc)
    case 'possession':
      return out.sort((a, b) => {
        const ya = a.status === 'Ready to Move' ? 0 : a.possessionYear
        const yb = b.status === 'Ready to Move' ? 0 : b.possessionYear
        return nullsLast(ya, yb, 1) || byDateDesc(a, b)
      })
    default:
      // available projects first, then featured, then newest
      return out.sort((a, b) =>
        Number(a.soldOut) - Number(b.soldOut) || Number(b.featured) - Number(a.featured) || byDateDesc(a, b))
  }
}

// ───────────────────────── facets ─────────────────────────

const keepSelected = (opts: FacetOption[], selected: string[], label: (v: string) => string) => {
  for (const v of selected) if (!opts.some(o => o.value === v)) opts.push({ value: v, label: label(v), count: 0 })
  return opts
}

/**
 * Counts for every option, given all the OTHER active filters (so a count is what you would get by
 * choosing that option). Options with no matches are dropped, except ones the visitor already selected.
 */
export function buildFacets(items: CatalogItem[], f: Filters): Facets {
  const tally = (group: FacetGroup, keysOf: (it: CatalogItem) => string[]) => {
    const m = new Map<string, number>()
    for (const it of applyFilters(items, f, group)) for (const k of keysOf(it)) m.set(k, (m.get(k) ?? 0) + 1)
    return m
  }

  const cat = tally('category', it => [it.category])
  const category = keepSelected(
    PROPERTY_CATEGORIES.filter(c => cat.has(c.value)).map(c => ({ value: c.value, label: c.label, count: cat.get(c.value)! })),
    f.category, categoryLabel)
  for (const [k, n] of cat) if (!category.some(c => c.value === k)) category.push({ value: k, label: categoryLabel(k), count: n })

  const z = tally('zone', it => [it.zone])
  const zone = keepSelected(
    [...z.entries()]
      .sort((a, b) => (a[0] === OTHER_ZONE ? 1 : b[0] === OTHER_ZONE ? -1 : 0) || b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, label: value, count })),
    f.zone, v => v)

  const b = tally('bhk', it => it.bhks)
  const bhk = keepSelected(
    BHK_OPTIONS.filter(o => b.has(o.value)).map(o => ({ value: o.value, label: o.label, count: b.get(o.value)! })),
    f.bhk, v => BHK_OPTIONS.find(o => o.value === v)?.label ?? v)

  const bu = tally('budget', it =>
    BUDGET_BUCKETS.filter(x => overlaps(it.priceMinL, it.priceMaxL, x.lo, x.hi, true)).map(x => x.value))
  const budget = keepSelected(
    BUDGET_BUCKETS.filter(x => bu.has(x.value)).map(x => ({ value: x.value, label: x.label, count: bu.get(x.value)! })),
    f.budget, v => BUDGET_BUCKETS.find(x => x.value === v)?.label ?? v)

  const st = tally('status', it => (it.status ? [it.status] : []))
  const status = keepSelected(
    STATUS_OPTIONS.filter(o => st.has(o.db)).map(o => ({ value: o.value, label: o.label, count: st.get(o.db)! })),
    f.status, v => STATUS_OPTIONS.find(o => o.value === v)?.label ?? v)

  const baseBy = applyFilters(items, f, 'by')
  const by = POSSESSION_BY
    .map(o => ({
      value: o.value,
      label: o.label,
      count: baseBy.filter(it => it.status === 'Ready to Move' || (it.possessionYear !== null && it.possessionYear <= o.year)).length,
    }))
    .filter(o => o.count > 0 || o.value === f.by)

  const sz = tally('size', it =>
    SIZE_BUCKETS.filter(x => overlaps(it.sizeMin, it.sizeMax, x.lo, x.hi, false)).map(x => x.value))
  const size = keepSelected(
    SIZE_BUCKETS.filter(x => sz.has(x.value)).map(x => ({ value: x.value, label: x.label, count: sz.get(x.value)! })),
    f.size, v => SIZE_BUCKETS.find(x => x.value === v)?.label ?? v)

  const bd = tally('builder', it => (it.developer ? [it.developer] : []))
  const builder = keepSelected(
    [...bd.entries()].sort((a, c) => c[1] - a[1] || a[0].localeCompare(c[0])).map(([value, count]) => ({ value, label: value, count })),
    f.builder, v => v)

  const soldOutCount = applyFilters(items, { ...f, hideSold: false }, 'hideSold').filter(it => it.soldOut).length

  return { category, zone, bhk, budget, status, by, size, builder, soldOutCount }
}

// ───────────────────────── active filter chips ─────────────────────────

export type ActiveChip = { group: keyof Filters; value: string; label: string }

export function activeChips(f: Filters, facets: Facets): ActiveChip[] {
  const out: ActiveChip[] = []
  const labelOf = (opts: FacetOption[], v: string) => opts.find(o => o.value === v)?.label ?? v
  if (f.q) out.push({ group: 'q', value: f.q, label: `“${f.q}”` })
  if (f.area) out.push({ group: 'area', value: f.area, label: f.area })
  f.category.forEach(v => out.push({ group: 'category', value: v, label: labelOf(facets.category, v) }))
  f.zone.forEach(v => out.push({ group: 'zone', value: v, label: v }))
  f.bhk.forEach(v => out.push({ group: 'bhk', value: v, label: labelOf(facets.bhk, v) }))
  f.budget.forEach(v => out.push({ group: 'budget', value: v, label: labelOf(facets.budget, v) }))
  f.status.forEach(v => out.push({ group: 'status', value: v, label: labelOf(facets.status, v) }))
  if (f.by) out.push({ group: 'by', value: f.by, label: labelOf(facets.by, f.by) })
  f.size.forEach(v => out.push({ group: 'size', value: v, label: `${labelOf(facets.size, v)} sq ft` }))
  f.builder.forEach(v => out.push({ group: 'builder', value: v, label: v }))
  if (f.hideSold !== HIDE_SOLD_OUT_BY_DEFAULT) {
    out.push({ group: 'hideSold', value: '1', label: f.hideSold ? 'Sold out hidden' : 'Sold out shown' })
  }
  return out
}

/** Removes one chip's value from the filters (resets page). */
export function removeChip(f: Filters, chip: ActiveChip): Filters {
  const next: Filters = { ...f, page: 1 }
  switch (chip.group) {
    case 'q': next.q = ''; break
    case 'area': next.area = ''; break
    case 'by': next.by = ''; break
    case 'hideSold': next.hideSold = HIDE_SOLD_OUT_BY_DEFAULT; break
    case 'category': case 'zone': case 'bhk': case 'budget': case 'status': case 'size': case 'builder':
      next[chip.group] = (f[chip.group] as string[]).filter(v => v !== chip.value); break
  }
  return next
}

export function clearFilters(f: Filters): Filters {
  return { ...EMPTY_FILTERS, sort: f.sort }
}

// ───────────────────────── home page helpers ─────────────────────────

export function formatLakhs(l: number): string {
  if (l >= 100) {
    const cr = l / 100
    return `₹${cr >= 10 ? cr.toFixed(0) : parseFloat(cr.toFixed(2))} Cr`
  }
  return `₹${Math.round(l)} L`
}

export type ZoneSummary = { zone: string; count: number; builders: number; fromL: number | null }

/** Live count / entry price / builder count per locality, available (not sold out) projects only. */
export function summariseZones(items: CatalogItem[]): ZoneSummary[] {
  const map = new Map<string, { count: number; builders: Set<string>; from: number | null }>()
  for (const it of items) {
    if (it.soldOut) continue
    const e = map.get(it.zone) ?? { count: 0, builders: new Set<string>(), from: null }
    e.count++
    if (it.developer) e.builders.add(it.developer)
    if (it.priceMinL !== null) e.from = e.from === null ? it.priceMinL : Math.min(e.from, it.priceMinL)
    map.set(it.zone, e)
  }
  return [...map.entries()]
    .map(([zone, e]) => ({ zone, count: e.count, builders: e.builders.size, fromL: e.from }))
    .sort((a, b) => b.count - a.count)
}
