// Loads every active property once (cached for 60s) in a slim shape, so the properties page can
// filter, count and sort in memory, and the homepage can show live locality numbers.
import { unstable_cache } from 'next/cache'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { canonicalizeBuilders, toCatalogItem, type CatalogItem, type RawProperty } from './propertyFilters'

const COLUMNS = [
  'id', 'slug', 'name', 'developer', 'location', 'area', 'city', 'category', 'cover_image_url',
  'price_label', 'price_min', 'price_max', 'configuration', 'carpet_area_min', 'carpet_area_max',
  'possession_status', 'target_possession', 'land_parcel', 'towers', 'floors', 'is_featured', 'created_at',
].join(',')

async function loadCatalog(): Promise<CatalogItem[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) {
    console.error('[catalog] Supabase environment variables are missing')
    return []
  }
  // public read with the anon key, no cookies, so the result can be cached across visitors
  const supabase = createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

  const rows: RawProperty[] = []
  const PAGE = 1000 // Supabase returns at most 1000 rows per request
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('properties')
      .select(COLUMNS)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) {
      console.error('[catalog] could not load properties:', error.message)
      break
    }
    const batch = (data ?? []) as unknown as RawProperty[]
    rows.push(...batch)
    if (batch.length < PAGE) break
  }
  return canonicalizeBuilders(rows.filter(r => r.name && r.slug).map(toCatalogItem))
}

export const getCatalog = unstable_cache(loadCatalog, ['catalog-v1'], { revalidate: 60, tags: ['properties'] })
