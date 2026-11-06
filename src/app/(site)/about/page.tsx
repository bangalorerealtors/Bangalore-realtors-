import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'About Us | Bangalore Realtors',
  description: 'Learn about Bangalore Realtors — your trusted partner for premium real estate in Bangalore since 2010.',
}

const stats = [
  { value: '10+', label: 'Years serving Bangalore' },
  { value: '1,200+', label: 'Successful Transactions' },
  { value: '3,500+', label: 'Families Who Trust Us' },
  { value: '98%', label: 'Client Satisfaction' },
]

const values = [
  {
    title: 'Integrity First',
    desc: 'We operate with complete transparency — always. No hidden charges, no commission-driven recommendations, no misleading information. Every listing we present is independently verified and K-RERA compliant. Because you deserve counsel you can trust without reservation.',
  },
  {
    title: 'Deep Local Expertise',
    desc: '10 years, exclusively in Bangalore. We have witnessed the city transform — from quiet residential pockets to world-class technology corridors. That institutional knowledge of micro-markets, upcoming infrastructure, and locality-level nuances is what separates advice from opinion, and expertise from experience.',
  },
  {
    title: 'End-to-End Support',
    desc: 'A home purchase is among the most significant decisions of your life. We honour that gravity by being present at every stage — property shortlisting, developer negotiations, site visits, home loan facilitation, legal due diligence, and registration — until the keys are in your hands.',
  },
  {
    title: 'K-RERA Compliant',
    desc: 'Every project we represent is registered under K-RERA. We meticulously verify developer track records, project documentation, and legal standing before presenting any property to a client. Your investment is protected not by chance, but by design.',
  },
]

const milestones = [
  { year: '2010', event: 'Founded with a singular conviction — honest, buyer-first real estate guidance for Bangalore\'s families.' },
  { year: '2013', event: 'Expanded to Whitefield and Sarjapur Road as the IT corridor entered its most transformational decade.' },
  { year: '2016', event: 'Launched our commercial real estate vertical, serving enterprises seeking office spaces across Electronic City and the Outer Ring Road.' },
  { year: '2019', event: 'Crossed 500 successful property transactions — a milestone built entirely on client referrals.' },
  { year: '2022', event: 'Formalised partnerships with 30+ respected developers including Prestige, Brigade, and Sobha — unlocking exclusive launch access for clients.' },
  { year: '2024', event: 'Launched our digital-first platform, bringing seamless property discovery to NRI investors and the modern Bangalore homebuyer.' },
]

export default function AboutPage() {
  const H2 = 'font-display text-[clamp(1.875rem,3.4vw,2.875rem)] font-medium leading-[1.1] tracking-[-0.02em] text-ink'
  return (
    <main>
      <section className="border-b border-line">
        <div className="wrap py-16 md:py-24">
          <h1 className="max-w-4xl font-display text-[clamp(2.5rem,5.2vw,4.5rem)] font-medium leading-[1.04] tracking-[-0.025em] text-ink">
            Bangalore’s most trusted real estate partner
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Ten years of integrity-first guidance, rooted in Bangalore and dedicated entirely to you.
          </p>
          <Link href="/contactus" className="mt-8 inline-flex rounded-lg bg-cta px-7 py-3.5 font-semibold text-cta-ink transition-colors hover:bg-cta-hover">Talk to our team</Link>
        </div>
      </section>

      <section className="border-b border-line bg-surface">
        <dl className="wrap grid grid-cols-2 gap-y-8 py-10 md:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`md:px-8 ${i > 0 ? 'md:border-l md:border-line' : 'md:pl-0'}`}>
              <dd className="font-display text-4xl font-medium text-ink md:text-5xl">{s.value}</dd>
              <dt className="mt-1 text-sm text-muted">{s.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap grid gap-12 py-20 md:py-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <h2 className={H2}>Built on trust, grown through relationships</h2>
        <div className="max-w-prose space-y-5 text-[1.0625rem] leading-relaxed text-muted">
          <p>Bangalore Realtors was founded in 2010 by Rahul, who saw that the biggest gap in real estate was not supply but integrity. After watching how hard it was to find unbiased advice, he set out to build a firm where the buyer’s interest always comes first.</p>
          <p>From a single desk we grew through something that cannot be manufactured: trust. One family referred us to another, and one honest recommendation earned ten more. Today our team covers every major locality in Bangalore, from the tech corridors of Whitefield and Electronic City to the lakeside precincts of Hebbal and the emerging frontier of Devanahalli.</p>
          <p>We have partnered with over 30 of India’s most respected developers and guided more than 1,200 transactions to completion. Our proudest achievement is the families who still call us first, years later, because our counsel has not changed: transparent, informed and entirely in their interest.</p>
        </div>
      </section>

      <section className="border-y border-line bg-surface py-20 md:py-28">
        <div className="wrap">
          <h2 className={H2}>What sets us apart</h2>
          <dl className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
            {values.map(v => (
              <div key={v.title} className="border-t-2 border-gold pt-4">
                <dt className="font-display text-xl font-medium text-ink">{v.title}</dt>
                <dd className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{v.desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="wrap grid gap-12 py-20 md:py-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <h2 className={H2}>Ten years of milestones</h2>
        <ol className="border-t border-ink">
          {milestones.map(m => (
            <li key={m.year} className="grid gap-x-8 gap-y-1 border-b border-line py-6 sm:grid-cols-[5rem_minmax(0,1fr)]">
              <span className="font-display text-2xl font-medium text-gold-text">{m.year}</span>
              <p className="max-w-xl leading-relaxed text-muted">{m.event}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line bg-surface py-20 md:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
          <h2 className={H2}>The person behind the promise</h2>
          <div className="max-w-prose">
            <p className="font-display text-3xl font-medium text-ink">Rahul</p>
            <p className="mt-1 font-semibold text-gold-text">Founder and CEO</p>
            <p className="mt-5 text-[1.0625rem] leading-relaxed text-muted">
              Rahul brings over ten years of deep Bangalore real estate experience and an uncompromising dedication to the buyer’s interest. His founding conviction, that honest counsel should never be a luxury, is still the north star of everything we do.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap py-20 text-center md:py-28">
        <h2 className={`${H2} mx-auto max-w-2xl`}>Ready to find your property?</h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted">Browse our listings or connect with Rahul directly.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/properties" className="rounded-lg bg-cta px-7 py-3.5 font-semibold text-cta-ink transition-colors hover:bg-cta-hover">Browse properties</Link>
          <Link href="/contactus" className="rounded-lg border border-ink px-7 py-3.5 font-semibold text-ink transition-colors hover:bg-ink hover:text-paper">Contact us</Link>
        </div>
      </section>
    </main>
  )
}
