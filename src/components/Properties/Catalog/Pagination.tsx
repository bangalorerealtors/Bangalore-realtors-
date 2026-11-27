import Link from 'next/link'
import { Icon } from '@iconify/react'

type Props = { page: number; pages: number; hrefFor: (page: number) => string }

function windowed(page: number, pages: number): (number | '…')[] {
  const set = new Set([1, pages, page, page - 1, page + 1])
  if (page <= 3) { set.add(2); set.add(3) }
  if (page >= pages - 2) { set.add(pages - 1); set.add(pages - 2) }
  const nums = [...set].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b)
  const out: (number | '…')[] = []
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push('…')
    out.push(n)
  })
  return out
}

export default function Pagination({ page, pages, hrefFor }: Props) {
  if (pages <= 1) return null
  const item = 'grid h-10 min-w-10 place-items-center rounded-lg border px-3 text-sm font-medium tabular-nums'
  return (
    <nav aria-label="Pagination" className="mt-12 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={`${item} border-line text-ink hover:border-ink`} aria-label="Previous page" rel="prev">
          <Icon icon="ph:caret-left" aria-hidden="true" />
        </Link>
      ) : null}
      {windowed(page, pages).map((n, i) =>
        n === '…' ? (
          <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden="true">…</span>
        ) : n === page ? (
          <span key={n} aria-current="page" className={`${item} border-ink bg-ink text-paper`}>{n}</span>
        ) : (
          <Link key={n} href={hrefFor(n)} className={`${item} border-line text-ink hover:border-ink`}>{n}</Link>
        ),
      )}
      {page < pages ? (
        <Link href={hrefFor(page + 1)} className={`${item} border-line text-ink hover:border-ink`} aria-label="Next page" rel="next">
          <Icon icon="ph:caret-right" aria-hidden="true" />
        </Link>
      ) : null}
    </nav>
  )
}
