import Link from 'next/link'

const GetInTouch: React.FC = () => (
  <section aria-labelledby="cta-heading" className="px-0 py-20 md:py-28">
    <div className="wrap">
      <div className="relative overflow-hidden rounded-3xl bg-forest px-7 py-16 text-white md:px-16 md:py-24">
        <svg className="pointer-events-none absolute -bottom-6 left-0 w-full" viewBox="0 0 1200 120" fill="none" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 100 C300 20 900 20 1200 100" stroke="var(--gold)" strokeWidth="2" opacity="0.8" />
        </svg>
        <div className="relative max-w-2xl">
          <h2 id="cta-heading" className="font-display text-[clamp(2rem,4.2vw,3.5rem)] font-medium leading-[1.06] tracking-[-0.02em]">
            Not sure which project fits? Tell us what matters.
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">
            Share your budget, locality and timeline. An advisor will shortlist projects and arrange site visits, with no pressure and no hidden charges.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/contactus" className="rounded-lg bg-gold-soft px-7 py-3.5 text-base font-semibold text-[#14201c] transition-colors hover:bg-white">Get in touch</Link>
            <a href="tel:+918296383275" className="rounded-lg border border-white/40 px-7 py-3.5 text-base font-semibold text-white transition-colors hover:bg-white hover:text-[#14201c]">Call +91 82963 83275</a>
          </div>
        </div>
      </div>
    </div>
  </section>
)

export default GetInTouch
