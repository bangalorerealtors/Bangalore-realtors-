import Link from 'next/link'

const stats = [
  { value: '10+', label: 'years advising Bangalore buyers' },
  { value: '1,200+', label: 'properties transacted' },
  { value: '3,500+', label: 'families served' },
  { value: '98%', label: 'client satisfaction' },
]

const values = [
  { title: 'Integrity first', desc: 'No hidden charges and no commission-driven recommendations. Every listing is independently verified and K-RERA compliant.' },
  { title: 'Deep local expertise', desc: 'Ten years, only in Bangalore. We know the micro-markets, the upcoming infrastructure and the details a brochure leaves out.' },
  { title: 'Support to the last step', desc: 'Shortlisting, site visits, home loans, legal checks and registration. We stay until the keys are in your hands.' },
  { title: 'K-RERA compliant', desc: 'We check developer credentials, project documents and legal standing before a project reaches you.' },
]

export default function AboutSection() {
  return (
    <section aria-labelledby="about-heading">
      <div className="border-y border-line bg-surface">
        <dl className="wrap grid grid-cols-2 gap-y-8 py-10 md:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`flex flex-col px-0 md:px-8 ${i > 0 ? 'md:border-l md:border-line' : 'md:pl-0'}`}>
              <dt className="order-2 mt-1 text-sm text-muted">{s.label}</dt>
              <dd className="font-display text-4xl font-medium tracking-[-0.02em] text-ink md:text-5xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="wrap grid gap-14 py-20 md:py-28 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
        <div>
          <h2 id="about-heading" className="font-display text-[clamp(1.875rem,3.4vw,2.875rem)] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
            Advice that stays on the buyer’s side
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            Honest guidance should not be a luxury. That conviction built Bangalore Realtors, and it is why more than 3,500 families have trusted us with one of the biggest decisions of their lives.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/about" className="rounded-lg bg-cta px-6 py-3 text-sm font-semibold text-cta-ink transition-colors hover:bg-cta-hover">Our story</Link>
            <Link href="/contactus" className="rounded-lg border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper">Talk to our team</Link>
          </div>
        </div>

        <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
          {values.map(v => (
            <div key={v.title} className="border-t-2 border-gold pt-4">
              <dt className="font-display text-xl font-medium text-ink">{v.title}</dt>
              <dd className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{v.desc}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
