import { useState } from 'react'
import { ChevronDown, Clock, Leaf, ShieldCheck, Store, Ticket, ArrowRight } from 'lucide-react'
import { HERO_FOOD_IMAGE } from '../../lib/foodImages'
import { Button, Card, FoodImage, PageHeader } from '../../components/ui'

const STEPS = [
  {
    step: '01',
    title: 'Discover evening surplus drops',
    body: 'Verified campus kitchens post freshly prepared unsold meals and Surprise Bags before closing — discounted 45–65%.',
    icon: Store,
  },
  {
    step: '02',
    title: 'Reserve in one tap',
    body: 'Lock in your portions immediately. Inventory updates live in the kitchen queue and you receive a unique LC-XXXX pickup code.',
    icon: Ticket,
  },
  {
    step: '03',
    title: 'Pick up & prevent waste',
    body: 'Walk over during the pickup window, show your code at the counter, and enjoy a hot meal while cutting food waste and CO₂e.',
    icon: Clock,
  },
]

const FAQS = [
  {
    q: 'Is the food fresh and safe to eat?',
    a: 'Yes. Every LastCall listing comes from the same-day batch prepared by verified campus partner kitchens and carries a strict closing-hour pickup window.',
  },
  {
    q: 'What is a Surprise Rescue Bag?',
    a: 'A curated pack of unsold items (for example bakery loaves, croissants, or wok combos) selected by the kitchen right before closing at a steep discount.',
  },
  {
    q: 'Can I cancel my reservation?',
    a: 'Yes. You can cancel any active reservation from My Reservations before handover, and the stock is immediately returned so another student can rescue it.',
  },
  {
    q: 'How is CO₂e savings calculated?',
    a: 'We multiply rescued food weight (kg) by a conservative campus emissions factor of 2.5 kg CO₂e prevented per kg of diverted food waste.',
  },
]

export function HowItWorksPage({ onNavigate }: { onNavigate: (route: string) => void }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Campus Guide"
        title="How Swiggy LastCall Works"
        description="Turning end-of-day kitchen surplus into affordable student meals across campus — zero extra packaging waste, zero delivery delays."
        actions={
          <Button
            onClick={() => onNavigate('discover')}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Explore Live Drops
          </Button>
        }
      />

      {/* 3-Step Grid */}
      <div className="grid gap-5 md:grid-cols-3">
        {STEPS.map((s) => {
          const Icon = s.icon
          return (
            <Card key={s.step} padding="lg" className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4EA] text-[#FC8019]">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-display text-sm font-bold text-[#C9C1B5]">{s.step}</span>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#1F1D1A]">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5E5A54]">{s.body}</p>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Editorial Promise Split */}
      <Card padding="none" className="overflow-hidden">
        <div className="grid lg:grid-cols-12">
          <div className="lg:col-span-5">
            <FoodImage src={HERO_FOOD_IMAGE} alt="Campus dining table" className="h-full min-h-[240px] w-full" />
          </div>
          <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[#1F1D1A]">
              Built for a triple win on campus
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#FAF8F5] border border-[#E8E3DC] p-4">
                <ShieldCheck className="h-5 w-5 text-[#FC8019]" />
                <p className="mt-2 text-sm font-bold text-[#1F1D1A]">Verified Kitchen Standards</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5E5A54]">
                  Only active, hygiene-verified campus partners can publish evening drops with strict cutoff times.
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] border border-[#E8E3DC] p-4">
                <Leaf className="h-5 w-5 text-[#15803D]" />
                <p className="mt-2 text-sm font-bold text-[#1F1D1A]">Measurable Campus Impact</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5E5A54]">
                  Every rescued portion updates student savings, kitchen revenue recovery, and campus CO₂e dashboards in real time.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* FAQ Accordion */}
      <section className="max-w-3xl space-y-3">
        <h2 className="font-display text-xl font-bold text-[#1F1D1A]">Frequently asked questions</h2>
        <div className="divide-y divide-[#E8E3DC] overflow-hidden rounded-2xl border border-[#E8E3DC] bg-white">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx
            return (
              <div key={faq.q}>
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#1F1D1A] hover:bg-[#FAF8F5] cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#8A847C] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm leading-relaxed text-[#5E5A54]">
                    {faq.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
