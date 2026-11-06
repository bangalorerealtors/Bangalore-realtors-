'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Icon } from '@iconify/react'
import { BUDGET_BUCKETS } from '@/lib/propertyFilters'

type Opt = { value: string; label: string }
type Props = { types: Opt[]; zones: Opt[]; bhks: Opt[]; hasPlots: boolean }

const field = 'w-full appearance-none rounded-lg border border-line bg-surface py-3 pl-3.5 pr-9 text-[0.9375rem] text-ink hover:border-ink'

export default function Finder({ types, zones, bhks }: Props) {
  const router = useRouter()
  const [type, setType] = useState('')
  const [zone, setZone] = useState('')
  const [bhk, setBhk] = useState('')
  const [budget, setBudget] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const p = new URLSearchParams()
    if (type) p.set('category', type)
    if (zone) p.set('zone', zone)
    if (bhk && type !== 'plot') p.set('bhk', bhk)
    if (budget) p.set('budget', budget)
    router.push(p.toString() ? `/properties?${p}` : '/properties')
  }

  const Select = ({ id, label, value, onChange, children }: { id: string; label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) => (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <div className="relative">
        <select id={id} value={value} onChange={e => onChange(e.target.value)} className={field}>{children}</select>
        <Icon icon="ph:caret-down" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
      </div>
    </div>
  )

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-surface p-5 shadow-lift sm:p-6" aria-label="Find a property">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink">I am looking for</legend>
        <div className="flex flex-wrap gap-2">
          {[{ value: '', label: 'Anything' }, ...types].map(t => (
            <button
              key={t.value || 'any'}
              type="button"
              aria-pressed={type === t.value}
              onClick={() => setType(t.value)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${type === t.value ? 'border-ink bg-ink text-paper' : 'border-line text-ink hover:border-ink'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Select id="f-zone" label="Locality" value={zone} onChange={setZone}>
          <option value="">All of Bangalore</option>
          {zones.map(z => <option key={z.value} value={z.value}>{z.label}</option>)}
        </Select>
        {type !== 'plot' && (
          <Select id="f-bhk" label="Bedrooms" value={bhk} onChange={setBhk}>
            <option value="">Any</option>
            {bhks.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
          </Select>
        )}
        <Select id="f-budget" label="Budget" value={budget} onChange={setBudget}>
          <option value="">Any</option>
          {BUDGET_BUCKETS.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
        </Select>
      </div>

      <button type="submit" className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-cta px-6 py-3.5 text-base font-semibold text-cta-ink transition-colors hover:bg-cta-hover sm:w-auto">
        <Icon icon="ph:magnifying-glass" className="text-lg" aria-hidden="true" />
        Search projects
      </button>
    </form>
  )
}
