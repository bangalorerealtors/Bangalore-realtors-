import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

const faqs = [
  { q: 'Which areas in Bangalore do you cover?', a: 'Every major locality, including Whitefield, Koramangala, Indiranagar, HSR Layout, Electronic City, Sarjapur Road, Hebbal and Devanahalli. Whether you want the city centre or its fastest-growing edges, our advisors know each neighbourhood they recommend.' },
  { q: 'What types of properties do you list?', a: 'Apartments, villas and plots. Every listing meets our verification standards and is K-RERA compliant.' },
  { q: 'How do I schedule a site visit?', a: 'Call, email or use the enquiry form. We schedule the visit at a time that suits you, with a locality specialist who can guide you beyond the brochure.' },
  { q: 'Do you help with home loans and legal checks?', a: 'Yes. We coordinate with leading banks and NBFCs for home loans, and handle title verification, encumbrance checks and registration support.' },
  { q: 'Are your listed properties RERA registered?', a: 'Yes. Every project is registered under K-RERA, and we verify developer track records and documents before presenting a property.' },
]

const FAQ: React.FC = () => (
  <section id="faqs" aria-labelledby="faq-heading" className="pb-20 md:pb-28">
    <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
      <div>
        <h2 id="faq-heading" className="font-display text-[clamp(1.875rem,3.4vw,2.875rem)] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
          Questions buyers ask us
        </h2>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-muted">
          Straight answers, not sales pitches. If yours is not here, we are a call away.
        </p>
      </div>
      <Accordion type="single" defaultValue="item-0" collapsible className="border-t border-ink">
        {faqs.map((f, i) => (
          <AccordionItem key={f.q} value={`item-${i}`} className="border-b border-line">
            <AccordionTrigger>{f.q}</AccordionTrigger>
            <AccordionContent>{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  </section>
)

export default FAQ
