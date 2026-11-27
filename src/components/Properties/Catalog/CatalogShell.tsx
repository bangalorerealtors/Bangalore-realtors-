'use client'
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Icon } from '@iconify/react'
import {
  SORT_OPTIONS, activeChips, clearFilters, filtersToParams, hasActiveFilters, removeChip,
  type FacetOption, type Facets, type Filters, type SortKey,
} from '@/lib/propertyFilters'

const nf = new Intl.NumberFormat('en-IN')

type Props = {
  filters: Filters
  facets: Facets
  total: number
  children: React.ReactNode
}

export default function CatalogShell({ filters, facets, total, children }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  // selections update instantly; the server result catches up a moment later
  const [current, setOptimistic] = useOptimistic(filters)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const go = (next: Filters) => {
    const qs = filtersToParams({ ...next, page: 1 }).toString()
    startTransition(() => {
      setOptimistic({ ...next, page: 1 })
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    })
  }

  const toggle = (group: 'category' | 'zone' | 'bhk' | 'budget' | 'status' | 'size' | 'builder', value: string) => {
    const has = current[group].includes(value)
    go({ ...current, [group]: has ? current[group].filter(v => v !== value) : [...current[group], value] })
  }

  const chips = useMemo(() => activeChips(current, facets), [current, facets])
  const anyActive = hasActiveFilters(current)

  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      {/* Desktop rail */}
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="thin-scroll sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
          <PanelHeader anyActive={anyActive} onClear={() => go(clearFilters(current))} />
          <FilterGroups current={current} facets={facets} go={go} toggle={toggle} />
        </div>
      </aside>

      <div className="min-w-0">
        {/* Mobile: always-visible search, no need to open the filters */}
        <div className="mb-4 lg:hidden">
          <SearchBox value={current.q} onCommit={q => go({ ...current, q })} mobile />
        </div>

        <Toolbar
          current={current}
          facets={facets}
          total={total}
          go={go}
          onOpenFilters={() => setDrawerOpen(true)}
          activeCount={chips.length}
        />

        {chips.length > 0 && (
          <ul className="mb-5 flex flex-wrap items-center gap-2" aria-label="Active filters">
            {chips.map(c => (
              <li key={`${c.group}:${c.value}`}>
                <button
                  type="button"
                  onClick={() => go(removeChip(current, c))}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-surface py-1.5 pl-3 pr-2 text-sm text-ink hover:border-ink"
                >
                  {c.label}
                  <Icon icon="ph:x" className="text-muted group-hover:text-ink" aria-hidden="true" />
                  <span className="sr-only">Remove filter</span>
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => go(clearFilters(current))} className="px-2 py-1.5 text-sm font-medium text-link underline underline-offset-4">
                Clear all
              </button>
            </li>
          </ul>
        )}

        <div aria-busy={isPending} className={`transition-opacity duration-200 ${isPending ? 'opacity-50' : ''}`}>
          {children}
        </div>
      </div>

      {drawerOpen && (
        <Drawer onClose={() => setDrawerOpen(false)} total={total} anyActive={anyActive} onClear={() => go(clearFilters(current))}>
          <FilterGroups current={current} facets={facets} go={go} toggle={toggle} showSearch={false} />
        </Drawer>
      )}
    </div>
  )
}

// ───────────────────────── toolbar ─────────────────────────

function Toolbar({
  current, facets, total, go, onOpenFilters, activeCount,
}: {
  current: Filters; facets: Facets; total: number; go: (f: Filters) => void; onOpenFilters: () => void; activeCount: number
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line pb-4">
      <button
        type="button"
        onClick={onOpenFilters}
        className="inline-flex items-center gap-2 rounded-lg border border-ink px-4 py-2.5 text-sm font-semibold text-ink lg:hidden"
      >
        <Icon icon="ph:sliders-horizontal" className="text-lg" aria-hidden="true" />
        Filters{activeCount > 0 && <span className="rounded-full bg-ink px-1.5 text-xs text-paper">{activeCount}</span>}
      </button>

      <p className="text-base text-ink" role="status" aria-live="polite">
        <span className="font-display text-2xl font-medium tabular-nums">{nf.format(total)}</span>{' '}
        <span className="text-muted">{total === 1 ? 'project' : 'projects'}</span>
      </p>

      <div className="ml-auto flex items-center gap-4">
        {facets.soldOutCount > 0 && (
          <button
            type="button"
            role="switch"
            aria-checked={current.hideSold}
            onClick={() => go({ ...current, hideSold: !current.hideSold })}
            className="inline-flex items-center gap-2.5 whitespace-nowrap text-sm text-ink"
          >
            <span className={`relative h-5 w-9 rounded-full transition-colors ${current.hideSold ? 'bg-cta' : 'bg-line'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${current.hideSold ? 'left-[1.125rem]' : 'left-0.5'}`} />
            </span>
            Hide sold out
            <span className="text-muted tabular-nums">({nf.format(facets.soldOutCount)})</span>
          </button>
        )}
        <label className="flex items-center gap-2 text-sm text-muted">
          <span className="hidden sm:inline">Sort by</span>
          <span className="relative">
            <select
              value={current.sort}
              onChange={e => go({ ...current, sort: e.target.value as SortKey })}
              className="cursor-pointer appearance-none rounded-lg border border-line bg-surface py-2.5 pl-3.5 pr-9 text-sm font-medium text-ink hover:border-ink"
              aria-label="Sort projects"
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <Icon icon="ph:caret-down" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          </span>
        </label>
      </div>
    </div>
  )
}

// ───────────────────────── filter panel ─────────────────────────

function PanelHeader({ anyActive, onClear }: { anyActive: boolean; onClear: () => void }) {
  return (
    <div className="mb-1 flex items-center justify-between border-b border-line pb-3">
      <h2 className="font-display text-xl font-medium text-ink">Filters</h2>
      {anyActive && (
        <button type="button" onClick={onClear} className="text-sm font-medium text-link underline underline-offset-4">
          Clear all
        </button>
      )}
    </div>
  )
}

type Toggle = (group: 'category' | 'zone' | 'bhk' | 'budget' | 'status' | 'size' | 'builder', value: string) => void

function FilterGroups({ current, facets, go, toggle, showSearch = true }: { current: Filters; facets: Facets; go: (f: Filters) => void; toggle: Toggle; showSearch?: boolean }) {
  return (
    <div>
      {showSearch && <SearchBox value={current.q} onCommit={q => go({ ...current, q })} />}

      {facets.category.length > 1 && (
        <Group title="Property type" open>
          <Chips options={facets.category} selected={current.category} onToggle={v => toggle('category', v)} />
        </Group>
      )}

      {facets.zone.length > 0 && (
        <Group title="Locality" open count={current.zone.length}>
          <CheckList options={facets.zone} selected={current.zone} onToggle={v => toggle('zone', v)} initial={7} filterable />
        </Group>
      )}

      {facets.bhk.length > 0 && (
        <Group title="Bedrooms" open count={current.bhk.length}>
          <Chips options={facets.bhk} selected={current.bhk} onToggle={v => toggle('bhk', v)} />
        </Group>
      )}

      {facets.budget.length > 0 && (
        <Group title="Budget" open count={current.budget.length}>
          <Chips options={facets.budget} selected={current.budget} onToggle={v => toggle('budget', v)} />
          <p className="mt-2.5 text-xs leading-relaxed text-muted">Projects without a listed price are left out when a budget is chosen.</p>
        </Group>
      )}

      {(facets.status.length > 0 || facets.by.length > 0) && (
        <Group title="Possession" open={current.status.length > 0 || !!current.by} count={current.status.length + (current.by ? 1 : 0)}>
          {facets.status.length > 0 && <Chips options={facets.status} selected={current.status} onToggle={v => toggle('status', v)} />}
          {facets.by.length > 0 && (
            <div className="mt-3">
              <p className="mb-2 text-xs text-muted">Ready or handed over</p>
              <Chips
                options={facets.by}
                selected={current.by ? [current.by] : []}
                onToggle={v => go({ ...current, by: current.by === v ? '' : v })}
              />
            </div>
          )}
        </Group>
      )}

      {facets.size.length > 0 && (
        <Group title="Size (sq ft)" open={current.size.length > 0} count={current.size.length}>
          <Chips options={facets.size} selected={current.size} onToggle={v => toggle('size', v)} />
        </Group>
      )}

      {facets.builder.length > 0 && (
        <Group title="Builder" open={current.builder.length > 0} count={current.builder.length}>
          <CheckList options={facets.builder} selected={current.builder} onToggle={v => toggle('builder', v)} initial={6} filterable placeholder="Find a builder" />
        </Group>
      )}
    </div>
  )
}

function Group({
  title, open, count = 0, children,
}: { title: string; open?: boolean; count?: number; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-line py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-[0.9375rem] font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          {title}
          {count > 0 && <span className="rounded-full bg-ink px-1.5 text-xs font-semibold text-paper">{count}</span>}
        </span>
        <Icon icon="ph:caret-down" className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  )
}

function Chips({ options, selected, onToggle }: { options: FacetOption[]; selected: string[]; onToggle: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => {
        const on = selected.includes(o.value)
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(o.value)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
              on ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink hover:border-ink'
            }`}
          >
            {o.label}
            <span className={`text-xs tabular-nums ${on ? 'text-paper/70' : 'text-muted'}`}>{nf.format(o.count)}</span>
          </button>
        )
      })}
    </div>
  )
}

function CheckList({
  options, selected, onToggle, initial, filterable, placeholder = 'Find a locality',
}: {
  options: FacetOption[]; selected: string[]; onToggle: (v: string) => void; initial: number; filterable?: boolean; placeholder?: string
}) {
  const [all, setAll] = useState(false)
  const [term, setTerm] = useState('')
  const searching = term.trim().length > 0
  const filtered = searching ? options.filter(o => o.label.toLowerCase().includes(term.trim().toLowerCase())) : options
  // selected options always stay visible
  const head = filtered.slice(0, initial)
  const extra = filtered.slice(initial)
  const shown = all || searching ? filtered : [...head, ...extra.filter(o => selected.includes(o.value))]
  const hidden = filtered.length - shown.length

  return (
    <div>
      {filterable && options.length > initial && (
        <div className="relative mb-2">
          <Icon icon="ph:magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={term}
            onChange={e => setTerm(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted"
          />
        </div>
      )}
      <ul>
        {shown.map(o => {
          const on = selected.includes(o.value)
          return (
            <li key={o.value}>
              <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-sm text-ink">
                <input type="checkbox" checked={on} onChange={() => onToggle(o.value)} className="peer sr-only" />
                <span className="grid h-[1.125rem] w-[1.125rem] shrink-0 place-items-center rounded border border-muted/60 bg-surface text-cta-ink peer-checked:border-cta peer-checked:bg-cta peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold">
                  {on && <Icon icon="ph:check-bold" className="text-xs" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                <span className="text-xs tabular-nums text-muted">{nf.format(o.count)}</span>
              </label>
            </li>
          )
        })}
      </ul>
      {filtered.length === 0 && <p className="py-2 text-sm text-muted">No match for “{term}”.</p>}
      {!searching && hidden > 0 && (
        <button type="button" onClick={() => setAll(true)} className="mt-1 text-sm font-medium text-link underline underline-offset-4">
          Show {hidden} more
        </button>
      )}
      {!searching && all && filtered.length > initial && (
        <button type="button" onClick={() => setAll(false)} className="mt-1 text-sm font-medium text-link underline underline-offset-4">
          Show fewer
        </button>
      )}
    </div>
  )
}

function SearchBox({ value, onCommit, mobile }: { value: string; onCommit: (q: string) => void; mobile?: boolean }) {
  const [draft, setDraft] = useState(value)
  const last = useRef(value)
  const inputRef = useRef<HTMLInputElement>(null)

  // keep the box in step when the filter changes elsewhere (chip removed, "Clear all")
  useEffect(() => {
    if (value !== last.current) { last.current = value; setDraft(value) }
  }, [value])

  useEffect(() => {
    if (draft.trim() === last.current) return
    const t = setTimeout(() => { last.current = draft.trim(); onCommit(draft.trim()) }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft])

  const commitNow = () => { last.current = draft.trim(); onCommit(draft.trim()) }
  const clear = () => { setDraft(''); last.current = ''; onCommit(''); inputRef.current?.focus() }

  return (
    <form
      role="search"
      onSubmit={e => { e.preventDefault(); commitNow(); inputRef.current?.blur() }}
      className={`relative ${mobile ? '' : 'mt-3'}`}
    >
      <Icon icon="ph:magnifying-glass" className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted ${mobile ? 'text-xl' : 'text-lg'}`} aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        value={draft}
        onChange={e => setDraft(e.target.value)}
        placeholder={mobile ? 'Search project, builder or area' : 'Project, builder or area'}
        aria-label="Search projects by name, builder or area"
        className={`w-full rounded-lg border border-line bg-surface pl-11 text-ink placeholder:text-muted hover:border-ink [&::-webkit-search-cancel-button]:hidden ${
          mobile ? 'py-3.5 pr-11 text-base shadow-sm' : 'py-2.5 pr-9 text-[0.9375rem]'
        }`}
      />
      {draft && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:text-ink"
        >
          <Icon icon="ph:x-circle-fill" className="text-xl" aria-hidden="true" />
        </button>
      )}
    </form>
  )
}

// ───────────────────────── mobile drawer ─────────────────────────

function Drawer({
  onClose, total, anyActive, onClear, children,
}: { onClose: () => void; total: number; anyActive: boolean; onClear: () => void; children: React.ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
      <div className="absolute inset-0 bg-ink/50" style={{ animation: 'fade-in .2s both' }} onClick={onClose} />
      <div
        className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-2xl bg-paper shadow-2xl"
        style={{ animation: 'sheet-in .28s cubic-bezier(.2,.7,.2,1) both' }}
        data-motion
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-xl font-medium text-ink">Filters</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close filters" className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink">
            <Icon icon="ph:x" aria-hidden="true" />
          </button>
        </div>
        <div className="thin-scroll flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        <div className="flex items-center gap-3 border-t border-line bg-paper px-5 py-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          {anyActive && (
            <button type="button" onClick={onClear} className="rounded-lg px-3 py-3 text-sm font-semibold text-ink underline underline-offset-4">
              Clear all
            </button>
          )}
          <button type="button" onClick={onClose} className="flex-1 rounded-lg bg-cta px-5 py-3 text-base font-semibold text-cta-ink">
            Show {nf.format(total)} {total === 1 ? 'project' : 'projects'}
          </button>
        </div>
      </div>
    </div>
  )
}
