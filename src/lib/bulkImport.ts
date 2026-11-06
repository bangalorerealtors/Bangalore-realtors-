// Pure helpers for the admin bulk-upload page. No React / Supabase imports so they can be unit tested.

export const TEMPLATE_HEADERS = [
  'BUILDER NAME', 'PROJECT NAME', 'LAND PARCEL', 'PROPERTY TYPE', 'TOWERS', 'FLOORS',
  'CONFIG', 'SBA', 'POSSESSION', 'PRICE', 'LOCATION', 'BROCHURE', 'IMAGES', 'RERA NUMBER',
] as const

export type TemplateHeader = (typeof TEMPLATE_HEADERS)[number]
export type CsvRow = Record<TemplateHeader, string>

// Header matching ignores case, spaces, underscores, punctuation and a leading BOM,
// and accepts a few common alternative names (e.g. Google Form question titles).
const HEADER_ALIASES: Record<TemplateHeader, string[]> = {
  'BUILDER NAME': ['BUILDERNAME', 'BUILDER', 'DEVELOPER', 'DEVELOPERNAME'],
  'PROJECT NAME': ['PROJECTNAME', 'PROJECT', 'PROPERTYNAME'],
  'LAND PARCEL': ['LANDPARCEL', 'LAND', 'LANDAREA'],
  'PROPERTY TYPE': ['PROPERTYTYPE', 'TYPE', 'CATEGORY'],
  'TOWERS': ['TOWERS', 'NOOFTOWERS', 'NUMBEROFTOWERS'],
  'FLOORS': ['FLOORS', 'NOOFFLOORS', 'NUMBEROFFLOORS'],
  'CONFIG': ['CONFIG', 'CONFIGURATION', 'BHK', 'UNITTYPES'],
  'SBA': ['SBA', 'SUPERBUILTUPAREA', 'SBASQFT', 'SBASQFT'],
  'POSSESSION': ['POSSESSION', 'POSSESSIONDATE', 'TARGETPOSSESSION'],
  'PRICE': ['PRICE', 'PRICERANGE'],
  'LOCATION': ['LOCATION', 'ADDRESS', 'LOCALITY'],
  'BROCHURE': ['BROCHURE', 'BROCHURELINK', 'BROCHUREURL'],
  'IMAGES': ['IMAGES', 'IMAGE', 'IMAGEURL', 'IMAGEURLS', 'IMAGELINKS', 'PHOTOS'],
  'RERA NUMBER': ['RERANUMBER', 'RERA', 'RERANO', 'RERAID', 'RERAREGISTRATION'],
}

const normKey = (s: string) => s.replace(/^\uFEFF/, '').toUpperCase().replace(/[^A-Z0-9]/g, '')

const HEADER_LOOKUP: Record<string, TemplateHeader> = (() => {
  const m: Record<string, TemplateHeader> = {}
  for (const h of TEMPLATE_HEADERS) {
    m[normKey(h)] = h
    for (const a of HEADER_ALIASES[h]) m[a] = h
  }
  return m
})()

// ───────────────────────── text cleaning ─────────────────────────

export function cleanText(input: unknown): string {
  let s = String(input ?? '')
  s = s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&') // last, so "&amp;lt;" is not double-decoded
  return s
    .replace(/[\u00a0\u200b\u200c\u200d\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// ───────────────────────── CSV parsing ─────────────────────────

function detectDelimiter(text: string): string {
  // look at the first line only (outside quotes)
  let inQ = false
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '"') inQ = !inQ
    else if (!inQ && (ch === '\n' || ch === '\r')) break
    else if (!inQ && ch in counts) counts[ch]++
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] > 0
    ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
    : ','
}

/** RFC-4180 style parser: quoted fields, "" escapes, embedded newlines, CRLF, BOM, ; or tab delimiters. */
export function parseCsvText(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '')
  const delim = detectDelimiter(text)
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += ch
    } else if (ch === '"' && field === '') {
      inQuotes = true
    } else if (ch === delim) {
      row.push(field); field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      rows.push(row); row = []
    } else field += ch
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(c => c.trim() !== ''))
}

export interface ParsedCsv {
  rows: CsvRow[]
  /** template columns that were not found in the file */
  missing: TemplateHeader[]
  /** file columns we did not recognise (they are ignored) */
  ignored: string[]
}

export function parseBulkCsv(text: string): ParsedCsv {
  const table = parseCsvText(text)
  if (table.length < 2) return { rows: [], missing: [...TEMPLATE_HEADERS], ignored: [] }

  const headerRow = table[0]
  const colFor: (TemplateHeader | null)[] = headerRow.map(h => HEADER_LOOKUP[normKey(h)] ?? null)
  const ignored = headerRow.filter((_, i) => !colFor[i]).map(h => cleanText(h)).filter(Boolean)
  const found = new Set(colFor.filter(Boolean) as TemplateHeader[])
  const missing = TEMPLATE_HEADERS.filter(h => !found.has(h))

  const rows = table.slice(1).map(cells => {
    const r = Object.fromEntries(TEMPLATE_HEADERS.map(h => [h, ''])) as CsvRow
    cells.forEach((v, i) => {
      const key = colFor[i]
      // if two columns map to the same header, keep the first non-empty
      if (key && !r[key]) r[key] = cleanText(v)
    })
    return r
  })
  return { rows, missing, ignored }
}

// ───────────────────────── field normalisers ─────────────────────────

export function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export type ImportCategory = 'apartment' | 'luxury-villa' | 'plot' | 'office-space' | 'residential'

export function mapCategory(type: string, projectName = ''): ImportCategory {
  const t = (type.trim() ? type : projectName).toUpperCase()
  if (/VILLA/.test(t)) return 'luxury-villa'
  if (/PLOT|LAND/.test(t)) return 'plot'
  if (/OFFICE|COMMERCIAL|RETAIL|SHOP/.test(t)) return 'office-space'
  if (/^RESIDENTIAL/.test(t.trim())) return 'residential'
  return 'apartment'
}

const CITY_RULES: [string, RegExp][] = [
  ['Bangalore', /bang?a?lore|bengaluru/i],
  ['Hyderabad', /hyderabad|secunderabad/i],
  ['Chennai', /chennai/i],
  ['Pune', /\bpune\b|pimpri|chinchwad/i],
  ['Mysore', /\bmysor?e\b(?!\s*(?:road|rd|highway|main))|\bmysuru\b/i],
  ['Mandya', /\bmandya\b/i],
  ['Ahmedabad', /ahmedabad/i],
  ['Mumbai', /mumbai|navi mumbai|palghar|bhiwandi/i],
  ['Goa', /\bgoa\b|panaji/i],
  ['Coimbatore', /coimbatore/i],
]

/** City is read from the end of LOCATION ("..., Sarjapur Road, Bangalore"). Defaults to Bangalore. */
export function detectCity(location: string): string {
  const parts = location.split(',').map(p => p.trim()).filter(Boolean)
  for (let i = parts.length - 1; i >= 0; i--) {
    for (const [city, re] of CITY_RULES) if (re.test(parts[i])) return city
  }
  return 'Bangalore'
}

/** Split on commas that are not inside (...) */
function splitTopLevel(s: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of s) {
    if (ch === '(') depth++
    if (ch === ')') depth = Math.max(0, depth - 1)
    if (ch === ',' && depth === 0) { out.push(cur); cur = '' } else cur += ch
  }
  out.push(cur)
  return out.map(x => x.trim()).filter(Boolean)
}

/**
 * "1, 2, 2.5 and 3 BHK" -> ["1 BHK","2 BHK","2.5 BHK","3 BHK"]
 * "Studio, 1, 2 BHK"    -> ["Studio","1 BHK","2 BHK"]
 * "30x40, 30x50"        -> ["30x40","30x50"]
 * "20 x 30 (East, North), 20 x 40" keeps the bracket text together.
 */
export function parseConfig(config: string): string[] {
  const c = cleanText(config)
  if (!c) return []
  const hasBhk = /bhk/i.test(c)
  const tokens = splitTopLevel(c.replace(/\s+(?:and|&)\s+/gi, ', '))
  const out: string[] = []
  for (let t of tokens) {
    if (hasBhk) {
      t = t.replace(/\bapartments?\b/gi, '').replace(/\s+/g, ' ').trim()
      const num = t.match(/^(\d+(?:\.\d+)?)\s*(?:bhk)?$/i)
      if (num) t = `${num[1]} BHK`
      else t = t.replace(/^(\d+(?:\.\d+)?)\s*bhk/i, '$1 BHK')
    }
    if (t && !out.some(o => o.toLowerCase() === t.toLowerCase())) out.push(t)
  }
  return out
}

/** Min / max across *all* numbers in the field, e.g. "986 to 1030, 1059 to 1088, 1480 to 1494" -> 986 / 1494 */
export function parseSbaRange(sba: string): { min: number | null; max: number | null } {
  const s = cleanText(sba).replace(/(\d),(?=\d{3}\b)/g, '$1') // 1,200 -> 1200
  const nums = (s.match(/\d+(?:\.\d+)?/g) ?? [])
    .map(Number)
    .filter(n => n >= 100 && n <= 100000)
    .map(n => Math.round(n))
  if (!nums.length) return { min: null, max: null }
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  return { min, max: max > min ? max : null }
}

/** "₹3.5 Cr to ₹4.85 CrSold out" -> { label: "₹3.5 Cr to ₹4.85 Cr (Sold out)", soldOut: true } */
export function cleanPrice(raw: string): { label: string | null; soldOut: boolean } {
  const s = cleanText(raw)
  const soldOut = /sold\s*out/i.test(s)
  let p = s.replace(/(?:[,\s]*\(?\s*sold\s*out\s*\)?)+/gi, '').replace(/^[,\s]+|[,\s]+$/g, '')
  if (/^(check current price|price on request|n\/?a|-+|tbd|tba)$/i.test(p)) p = ''
  if (p) return { label: soldOut ? `${p} (Sold out)` : p, soldOut }
  return { label: soldOut ? 'Sold out' : null, soldOut }
}

export type PossessionStatusValue = 'New Launch' | 'Under Construction' | 'Ready to Move'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function mapPossession(text: string, now: Date = new Date()): PossessionStatusValue | null {
  const t = cleanText(text).toLowerCase()
  if (!t) return null
  if (/\bready\b/.test(t)) return 'Ready to Move' // Ready to Move-In / Ready to Register / Ready to Build
  const y = t.match(/\b(20\d{2})\b/)
  if (!y) return null
  const year = Number(y[1])
  const m = t.match(new RegExp(`\\b(${MONTHS.join('|')})[a-z]*\\b`))
  const month = m ? MONTHS.indexOf(m[1]) : -1
  const ny = now.getFullYear()
  if (year < ny) return 'Ready to Move'
  if (year === ny && month !== -1 && month <= now.getMonth()) return 'Ready to Move'
  return 'Under Construction'
}

export function cleanRera(raw: string): string | null {
  const s = cleanText(raw).replace(/^[:\s-]+/, '').trim()
  if (!s || /^(n\/?a|none|nil|-+|applied|applied for)$/i.test(s)) return null
  return s
}

// ───────────────────────── images ─────────────────────────

function driveId(url: string): string | null {
  let u: URL
  try { u = new URL(url) } catch { return null }
  if (!/(^|\.)(drive|docs)\.google\.com$/i.test(u.hostname)) return null
  return u.searchParams.get('id') ?? u.pathname.match(/\/(?:file\/)?d\/([^/]+)/)?.[1] ?? null
}

/** Drive links -> direct thumbnail URL. Any other URL is only forced to https (never rewritten). */
export function normalizeImageUrl(raw: string): string | null {
  let url = raw.trim().replace(/^["'<(]+|[>"')]+$/g, '')
  if (!/^https?:\/\//i.test(url)) return null
  const id = driveId(url)
  if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w1600`
  url = url.replace(/^http:\/\//i, 'https://') // http images are blocked as mixed content on an https site
  return url.replace(/ /g, '%20')
}

/** IMAGES cell may hold several URLs separated by comma / semicolon / space / newline / pipe. */
export function parseImageUrls(field: string): string[] {
  const parts = field.split(/[\s,;|]+/).filter(Boolean)
  const out: string[] = []
  for (const p of parts) {
    const n = normalizeImageUrl(p)
    if (n && !out.includes(n)) out.push(n)
  }
  return out
}

// ───────────────────────── payload ─────────────────────────

export interface BuiltRow {
  name: string
  slug: string
  city: string
  soldOut: boolean
  images: string[]
  warnings: string[]
  /** full payload for a NEW property (includes safe defaults for every column) */
  insertPayload: Record<string, unknown>
}

export interface BuildOptions {
  hideSoldOut?: boolean
  now?: Date
}

export function buildRow(row: CsvRow, opts: BuildOptions = {}): BuiltRow {
  const name = cleanText(row['PROJECT NAME'])
  const location = cleanText(row['LOCATION'])
  const city = detectCity(location)
  const price = cleanPrice(row['PRICE'])
  const sba = parseSbaRange(row['SBA'])
  const images = parseImageUrls(row['IMAGES'])
  const possession = cleanText(row['POSSESSION'])
  const developer = cleanText(row['BUILDER NAME'])
  const warnings: string[] = []

  if (!name) warnings.push('Missing project name')
  if (!developer) warnings.push('Missing builder name')
  if (!location) warnings.push('Missing location')
  if (!images.length) warnings.push('No image URL')
  if (city !== 'Bangalore') warnings.push(`Outside Bangalore (${city})`)

  const insertPayload = {
    name,
    slug: slugify(name),
    developer: developer || 'Not specified',
    category: mapCategory(row['PROPERTY TYPE'], name),
    location: location || city,
    area: location || city,
    city,
    land_parcel: cleanText(row['LAND PARCEL']) || null,
    towers: cleanText(row['TOWERS']) || null,
    floors: cleanText(row['FLOORS']) || null,
    configuration: parseConfig(row['CONFIG']),
    carpet_area_min: sba.min,
    carpet_area_max: sba.max,
    possession_status: mapPossession(possession, opts.now),
    target_possession: possession || null,
    price_label: price.label,
    price_min: null,
    price_max: null,
    rera_number: cleanRera(row['RERA NUMBER']),
    brochure_drive_url: cleanText(row['BROCHURE']) || null,
    cover_image_url: images[0] ?? null,
    map_embed_url: null,
    description: null,
    pros: [], cons: [], amenities_internal: [], amenities_external: [],
    location_highlights: [], video_urls: [], banks_approved: [],
    is_featured: false,
    is_active: !(opts.hideSoldOut && price.soldOut),
    beds: null, baths: null, area_sqft: null,
    rera_possession: null, litigation: false,
  }

  return { name, slug: insertPayload.slug, city, soldOut: price.soldOut, images, warnings, insertPayload }
}

/**
 * Payload used when the slug already exists: only the columns this CSV actually supplies,
 * and never blank out data (description, pros/cons, amenities, featured flag, map…) that was
 * entered by hand in the admin. Empty CSV cells leave the existing value untouched.
 */
export function toUpdatePayload(b: BuiltRow, opts: BuildOptions = {}): Record<string, unknown> {
  const KEYS = [
    'name', 'developer', 'category', 'location', 'area', 'city', 'land_parcel', 'towers', 'floors',
    'configuration', 'carpet_area_min', 'carpet_area_max', 'possession_status', 'target_possession',
    'price_label', 'rera_number', 'brochure_drive_url', 'cover_image_url',
  ]
  const out: Record<string, unknown> = {}
  for (const k of KEYS) {
    const v = b.insertPayload[k]
    if (v === null || v === '' || (Array.isArray(v) && v.length === 0)) continue
    out[k] = v
  }
  if (opts.hideSoldOut && b.soldOut) out.is_active = false
  return out
}
