// Single source of truth for property categories.
// `value` is what is stored in properties.category and used in /properties?category=...
export const PROPERTY_CATEGORIES = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'luxury-villa', label: 'Villa' },
  { value: 'plot', label: 'Plot' },
  { value: 'office-space', label: 'Office Space' },
  { value: 'residential', label: 'Residential' },
] as const

export type CategoryValue = (typeof PROPERTY_CATEGORIES)[number]['value']

export function categoryLabel(value: string | null | undefined): string {
  if (!value) return ''
  const hit = PROPERTY_CATEGORIES.find(c => c.value === value)
  if (hit) return hit.label
  // legacy values saved by the old admin form ("villa", etc.)
  if (value === 'villa') return 'Villa'
  return value.replace(/-/g, ' ')
}
