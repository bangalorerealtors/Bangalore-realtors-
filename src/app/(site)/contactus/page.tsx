'use client'
import { useState } from 'react'
import { Icon } from '@iconify/react'
import PhoneInput from '@/components/shared/PhoneInput'

const PROPERTY_TYPES = ['Apartment', 'Villa', 'Plot', 'Office Space']
const BUDGETS = [
  'Under ₹50 Lakhs',
  '₹50L – ₹1 Cr',
  '₹1 Cr – ₹1.5 Cr',
  '₹1.5 Cr – ₹2 Cr',
  '₹2 Cr – ₹3 Cr',
  '₹3 Cr – ₹5 Cr',
  'Above ₹5 Cr',
]

export default function ContactUs() {
  const [form, setForm] = useState({
    name: '', phone: '', countryCode: '+91', email: '',
    property_type: '', budget: '', message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const set = (field: string, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.name,
          phone: `${form.countryCode} ${form.phone}`,
          email: form.email || undefined,
          property_slug: 'contact-form',
          property_name: `${form.property_type || 'General'} — Budget: ${form.budget || 'Not specified'}`,
        }),
      })
      if (!res.ok) throw new Error('Failed')
      setSuccess(true)
    } catch {
      setError('Something went wrong. Please try again.')
    }
    setSubmitting(false)
  }

  const inp = 'w-full rounded-lg border border-line bg-surface px-4 py-3.5 text-ink placeholder:text-muted hover:border-ink'
  const label = 'mb-1.5 block text-sm font-medium text-ink'

  return (
    <main className="wrap py-14 md:py-20">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div>
          <h1 className="font-display text-[clamp(2.25rem,4.6vw,3.75rem)] font-medium leading-[1.05] tracking-[-0.02em] text-ink">Tell us what you are looking for</h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
            Share your budget and preferred locality. Our team will reply within 24 hours with projects that fit.
          </p>
          <ul className="mt-10 space-y-5 border-t border-ink pt-8 text-ink">
            <li><a href="tel:+918296383275" className="group flex items-center gap-4"><Icon icon="ph:phone" className="text-2xl text-gold-text" aria-hidden="true" /><span className="group-hover:underline">+91 82963 83275</span></a></li>
            <li><a href="mailto:info@bangalorerealtors.com" className="group flex items-center gap-4"><Icon icon="ph:envelope-simple" className="text-2xl text-gold-text" aria-hidden="true" /><span className="group-hover:underline">info@bangalorerealtors.com</span></a></li>
            <li className="flex items-center gap-4"><Icon icon="ph:map-pin" className="text-2xl text-gold-text" aria-hidden="true" />Koramangala, Bangalore 560095</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-lift md:p-10">
          {success ? (
            <div className="py-16 text-center">
              <Icon icon="ph:check-circle-fill" className="mx-auto text-5xl text-ok" aria-hidden="true" />
              <h2 className="mt-4 font-display text-3xl font-medium text-ink">Thank you</h2>
              <p className="mx-auto mt-2 max-w-sm text-muted" role="status">We have your enquiry and will get back to you within 24 hours.</p>
              <button type="button" onClick={() => setSuccess(false)} className="mt-6 text-sm font-semibold text-link underline underline-offset-4">Send another enquiry</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <label htmlFor="c-name" className={label}>Full name</label>
                <input id="c-name" type="text" required autoComplete="name" value={form.name} onChange={e => set('name', e.target.value)} className={inp} />
              </div>
              <div>
                <label className={label}>Phone number</label>
                <PhoneInput value={form.phone} countryCode={form.countryCode} onChange={v => set('phone', v)} onCountryChange={v => set('countryCode', v)} required className='w-full' />
              </div>
              <div>
                <label htmlFor="c-email" className={label}>Email <span className="font-normal text-muted">(optional)</span></label>
                <input id="c-email" type="email" autoComplete="email" value={form.email} onChange={e => set('email', e.target.value)} className={inp} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-type" className={label}>Property type</label>
                  <div className="relative">
                    <select id="c-type" value={form.property_type} onChange={e => set('property_type', e.target.value)} className={`${inp} appearance-none pr-10`}>
                      <option value="">Any</option>
                      {PROPERTY_TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                    <Icon icon="ph:caret-down" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                  </div>
                </div>
                <div>
                  <label htmlFor="c-budget" className={label}>Budget</label>
                  <div className="relative">
                    <select id="c-budget" value={form.budget} onChange={e => set('budget', e.target.value)} className={`${inp} appearance-none pr-10`}>
                      <option value="">Any</option>
                      {BUDGETS.map(b => <option key={b}>{b}</option>)}
                    </select>
                    <Icon icon="ph:caret-down" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                  </div>
                </div>
              </div>
              <div>
                <label htmlFor="c-msg" className={label}>Anything else? <span className="font-normal text-muted">(optional)</span></label>
                <textarea id="c-msg" rows={4} value={form.message} onChange={e => set('message', e.target.value)} className={`${inp} resize-none`} />
              </div>
              {error && (
                <div role="alert" className="flex items-center gap-2 rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-ink">
                  <Icon icon="ph:warning-circle" className="text-warn" aria-hidden="true" /> {error}
                </div>
              )}
              <button type="submit" disabled={submitting} className="flex items-center justify-center gap-2 rounded-lg bg-cta px-8 py-4 text-base font-semibold text-cta-ink transition-colors hover:bg-cta-hover disabled:opacity-60 sm:w-fit">
                {submitting ? <><Icon icon="ph:circle-notch" className="animate-spin" aria-hidden="true" /> Sending</> : 'Send enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
