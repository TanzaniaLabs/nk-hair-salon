import { useEffect, useState, type FormEvent } from 'react'

type ServiceCategory =
  | 'Signature Styling'
  | 'Protective Artistry'
  | 'Treatment & Care'
  | 'General Consultation'

const SERVICE_OPTIONS: ServiceCategory[] = [
  'Signature Styling',
  'Protective Artistry',
  'Treatment & Care',
  'General Consultation',
]

const SALON_EMAIL = 'hello@nkhairsalon.com'

const STUDIO_PILLARS = [
  ['01', 'Consult', 'We begin with your hair history, lifestyle, and vision.'],
  ['02', 'Create', 'Your service is adapted in real time with precision and care.'],
  ['03', 'Continue', 'You leave with simple guidance that works beyond the salon.'],
] as const

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [selectedService, setSelectedService] = useState<ServiceCategory>('Signature Styling')
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [preferredWindow, setPreferredWindow] = useState('Weekday Morning')
  const [notes, setNotes] = useState('')
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (!bookingOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBookingOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [bookingOpen])

  const openBooking = (service: ServiceCategory = 'Signature Styling') => {
    setSelectedService(service)
    setSubmitted(false)
    setMobileMenuOpen(false)
    setBookingOpen(true)
  }

  const handleBookingSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
  }

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(`Appointment Request — ${selectedService}`)
    const body = encodeURIComponent(
      [
        `Hello NK HAIR SALON,`,
        ``,
        `Name: ${guestName || 'Not provided'}`,
        `Email: ${guestEmail || 'Not provided'}`,
        `Service: ${selectedService}`,
        `Preferred Window: ${preferredWindow}`,
        `Hair Goals / Notes: ${notes || 'None'}`,
      ].join('\n'),
    )
    return `mailto:${SALON_EMAIL}?subject=${subject}&body=${body}`
  }

  const downloadLogo = async () => {
    await document.fonts.ready

    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 1200

    const context = canvas.getContext('2d')
    if (!context) return

    context.fillStyle = '#f3eadf'
    context.fillRect(0, 0, canvas.width, canvas.height)

    const mark = new Image()
    mark.src = '/nk-mark.png'
    await mark.decode()

    const markWidth = 260
    const markHeight = markWidth * (mark.height / mark.width)
    context.drawImage(mark, (canvas.width - markWidth) / 2, 145, markWidth, markHeight)

    context.fillStyle = '#000000'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.font = '500 176px "Cormorant Garamond", serif'
    context.fillText('NK', canvas.width / 2, 660)

    const drawTrackedText = (
      text: string,
      centerX: number,
      y: number,
      tracking: number,
    ) => {
      const widths = [...text].map((character) => context.measureText(character).width)
      const totalWidth =
        widths.reduce((total, width) => total + width, 0) + tracking * (text.length - 1)
      let x = centerX - totalWidth / 2

      context.textAlign = 'left'
      for (const [index, character] of [...text].entries()) {
        context.fillText(character, x, y)
        x += widths[index] + tracking
      }
    }

    context.font = '500 34px "Montserrat", sans-serif'
    drawTrackedText('hair salon', canvas.width / 2, 790, 18)

    context.font = '600 22px "Montserrat", sans-serif'
    drawTrackedText('BEAUTY BEGINS WITH YOU.', canvas.width / 2, 875, 8)

    canvas.toBlob((blob) => {
      if (!blob) return

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'nk-hair-salon.png'
      link.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  }

  return (
    <main className="min-h-screen bg-white text-[#1d1d1f]">
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
          <a
            href="#"
            className="font-serif text-xl font-semibold tracking-[-0.04em] sm:text-2xl"
          >
            NK HAIR SALON
          </a>

          <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
            <a href="#experience" className="text-xs text-black/70 transition-colors hover:text-black">
              Experience
            </a>
            <a href="#services" className="text-xs text-black/70 transition-colors hover:text-black">
              Services
            </a>
            <a href="#studio" className="text-xs text-black/70 transition-colors hover:text-black">
              Studio
            </a>
            <a href="#contact" className="text-xs text-black/70 transition-colors hover:text-black">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openBooking('Signature Styling')}
              className="rounded-full bg-black px-4 py-2 text-xs font-medium text-white transition-transform hover:scale-[1.03]"
            >
              Book now
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-black md:hidden"
            >
              <span className="sr-only">Menu</span>
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" d="M5 5l10 10M15 5L5 15" />
                ) : (
                  <path strokeLinecap="round" d="M3 6h14M3 10h14M3 14h14" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-black/[0.06] bg-white/95 px-5 py-4 md:hidden"
          >
            <div className="flex flex-col gap-3 text-sm text-black/75">
              <a
                href="#experience"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-black"
              >
                Experience
              </a>
              <a
                href="#services"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-black"
              >
                Services
              </a>
              <a
                href="#studio"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-black"
              >
                Studio
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-black"
              >
                Contact
              </a>
            </div>
          </nav>
        )}
      </header>

      <section className="overflow-hidden px-5 pt-24 text-center md:pt-32">
        <p className="text-sm font-semibold tracking-wide text-[#9a533e]">NK HAIR SALON</p>
        <h1 className="mx-auto mt-5 max-w-5xl text-[clamp(3.6rem,9vw,7.8rem)] font-semibold leading-[0.92] tracking-[-0.065em]">
          Beautiful hair.
          <span className="block text-black/40">Completely you.</span>
        </h1>
        <p className="mx-auto mt-7 max-w-xl text-lg leading-7 text-black/55 md:text-xl">
          Personal care, expert technique, and styling that celebrates your natural beauty.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => openBooking('Signature Styling')}
            className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-transform hover:scale-[1.03]"
          >
            Reserve your chair
          </button>
          <a href="#services" className="text-sm font-medium text-[#8b4b38] hover:underline">
            Explore services <span aria-hidden="true">›</span>
          </a>
        </div>

        <div className="relative mx-auto mt-16 flex min-h-[520px] max-w-6xl items-center justify-center overflow-hidden rounded-[2.5rem] bg-[radial-gradient(circle_at_50%_40%,#fffaf2_0%,#ead9c4_48%,#c88d72_100%)] px-6 md:min-h-[650px]">
          <div className="absolute top-[-22%] left-1/2 h-[540px] w-[540px] -translate-x-1/2 rounded-full bg-white/40 blur-3xl" />
          <div className="relative flex min-h-[430px] w-full max-w-[390px] flex-col items-center justify-center rounded-[2.75rem] border border-white/60 bg-white/55 px-8 shadow-[0_30px_90px_rgba(57,35,25,0.18)] backdrop-blur-xl">
            <img
              src="/nk-mark.png"
              alt="NK HAIR SALON illustrated profile"
              className="h-56 w-auto object-contain md:h-64"
            />
            <p className="mt-7 font-serif text-7xl font-medium tracking-[-0.07em]">NK</p>
            <p className="mt-2 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-black/55">
              hair salon
            </p>
          </div>
        </div>
      </section>

      <section id="experience" className="px-5 py-28 text-center md:py-40">
        <p className="text-sm font-semibold text-[#9a533e]">Designed around you</p>
        <h2 className="mx-auto mt-4 max-w-4xl text-5xl font-semibold leading-[0.96] tracking-[-0.055em] md:text-7xl">
          Less rush. More care.
          <span className="block text-black/35">Better hair.</span>
        </h2>
        <p className="mx-auto mt-7 max-w-2xl text-lg leading-7 text-black/55">
          Every visit starts with listening. We tailor the service, products, and finish to
          your texture, routine, and goals.
        </p>
      </section>

      <section id="services" className="bg-[#f5f5f7] px-5 py-24 md:py-32">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#9a533e]">Our services</p>
              <h2 className="mt-3 text-5xl font-semibold tracking-[-0.05em] md:text-6xl">
                Care, considered.
              </h2>
            </div>
            <p className="max-w-md text-base leading-6 text-black/50">
              Elevated essentials for healthy hair, effortless style, and lasting confidence.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <article className="relative flex min-h-[520px] flex-col justify-between overflow-hidden rounded-[2rem] bg-[#17120f] p-8 text-white md:row-span-2 md:p-12">
              <div className="relative z-10">
                <p className="text-sm font-medium text-white/55">Signature styling</p>
                <h3 className="mt-4 max-w-md text-4xl font-semibold leading-tight tracking-[-0.04em] md:text-5xl">
                  A finish that feels like you.
                </h3>
                <p className="mt-5 max-w-sm leading-7 text-white/55">
                  From silk presses to sculpted sets, every detail is tailored to your texture
                  and personal style.
                </p>
                <button
                  type="button"
                  onClick={() => openBooking('Signature Styling')}
                  className="mt-7 inline-flex items-center gap-1.5 text-sm font-medium text-[#e4b89e] transition-colors hover:text-white"
                >
                  Book signature styling <span aria-hidden="true">›</span>
                </button>
              </div>
              <div className="absolute right-[-15%] bottom-[-12%] flex h-[360px] w-[360px] items-center justify-center rounded-full bg-[#d9b795]">
                <img src="/nk-mark.png" alt="" className="h-56 w-auto object-contain" />
              </div>
            </article>

            <article className="flex min-h-[250px] flex-col justify-between rounded-[2rem] bg-white p-8 md:p-10">
              <div>
                <p className="text-sm font-medium text-[#9a533e]">Protective artistry</p>
                <h3 className="mt-5 text-3xl font-semibold tracking-[-0.035em]">
                  Beautiful by design.
                </h3>
                <p className="mt-4 max-w-md leading-7 text-black/50">
                  Thoughtful braids and twists with an emphasis on comfort, scalp health, and
                  longevity.
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => openBooking('Protective Artistry')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8b4b38] hover:underline"
                >
                  Book protective artistry <span aria-hidden="true">›</span>
                </button>
              </div>
            </article>

            <article className="flex min-h-[250px] flex-col justify-between rounded-[2rem] bg-[#ead9c4] p-8 md:p-10">
              <div>
                <p className="text-sm font-medium text-[#7f4434]">Treatment & care</p>
                <h3 className="mt-5 text-3xl font-semibold tracking-[-0.035em]">
                  Healthy starts here.
                </h3>
                <p className="mt-4 max-w-md leading-7 text-black/55">
                  Restorative treatments selected for your scalp, moisture balance, and hair
                  goals.
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => openBooking('Treatment & Care')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6f3a2c] hover:underline"
                >
                  Book treatment & care <span aria-hidden="true">›</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="studio" className="bg-black px-5 py-28 text-center text-white md:py-40">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-semibold text-[#d39b7d]">The NK HAIR SALON standard</p>
          <h2 className="mt-5 text-[clamp(3.5rem,8vw,7rem)] font-semibold leading-[0.95] tracking-[-0.06em]">
            Expertise you can feel.
          </h2>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-7 text-white/55">
            Calm appointments. Clear guidance. Exceptional technique. A salon experience
            created to make care feel effortless.
          </p>
          <div className="mt-16 grid gap-px overflow-hidden rounded-[2rem] bg-white/15 text-left md:grid-cols-3">
            {STUDIO_PILLARS.map(([number, title, text]) => (
              <article key={number} className="bg-[#111] p-8 md:p-10">
                <p className="text-xs font-semibold text-white/35">{number}</p>
                <h3 className="mt-10 text-2xl font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-white/50">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="px-5 py-28 text-center md:py-40">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-semibold text-[#9a533e]">Your next look starts here</p>
          <h2 className="mt-5 text-5xl font-semibold leading-[0.96] tracking-[-0.055em] md:text-7xl">
            Ready when you are.
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-7 text-black/50">
            Tell us what you’re imagining. We’ll help you choose the right service.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => openBooking('General Consultation')}
              className="rounded-full bg-black px-7 py-3.5 text-sm font-medium text-white transition-transform hover:scale-[1.03]"
            >
              Start a conversation
            </button>
            <a
              href={`mailto:${SALON_EMAIL}`}
              className="rounded-full border border-black/15 px-7 py-3.5 text-sm font-medium text-black transition-colors hover:border-black"
            >
              {SALON_EMAIL}
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-black/[0.08] px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-serif text-4xl font-semibold tracking-[-0.05em]">
              NK HAIR SALON
            </p>
            <p className="mt-2 text-xs text-black/45">Beauty begins with you.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-black/50">
            <a href="#experience" className="hover:text-black">
              Experience
            </a>
            <a href="#services" className="hover:text-black">
              Services
            </a>
            <a href="#studio" className="hover:text-black">
              Studio
            </a>
            <button type="button" onClick={downloadLogo} className="hover:text-black">
              Download logo
            </button>
            <a href={`mailto:${SALON_EMAIL}`} className="hover:text-black">
              Contact
            </a>
            <span>© 2026 NK HAIR SALON</span>
          </div>
        </div>
      </footer>

      {bookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setBookingOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
            className="w-full max-w-lg rounded-[2rem] bg-white p-7 shadow-2xl md:p-9"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9a533e]">
                  NK HAIR SALON
                </p>
                <h2
                  id="booking-modal-title"
                  className="mt-2 text-3xl font-semibold tracking-[-0.03em]"
                >
                  {submitted ? 'Request prepared.' : 'Reserve your chair.'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                aria-label="Close booking dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-black/60 hover:text-black"
              >
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path strokeLinecap="round" d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            </div>

            {submitted ? (
              <div className="mt-6 space-y-5">
                <p className="text-sm leading-6 text-black/60">
                  Thank you{guestName ? `, ${guestName}` : ''}. Your{' '}
                  <span className="font-medium text-black">{selectedService}</span> inquiry for{' '}
                  <span className="font-medium text-black">{preferredWindow}</span> is ready to send
                  to our salon concierge.
                </p>
                <div className="rounded-2xl bg-[#f5f5f7] p-4 text-xs leading-6 text-black/70">
                  <p>
                    <strong className="text-black">Service:</strong> {selectedService}
                  </p>
                  <p>
                    <strong className="text-black">Preferred window:</strong> {preferredWindow}
                  </p>
                  {notes && (
                    <p>
                      <strong className="text-black">Notes:</strong> {notes}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href={buildMailtoHref()}
                    className="rounded-full bg-black px-6 py-3 text-xs font-medium text-white transition-transform hover:scale-[1.02]"
                  >
                    Send via Email
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="rounded-full border border-black/15 px-5 py-3 text-xs font-medium text-black hover:border-black"
                  >
                    Edit details
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-black/70">Service</label>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {SERVICE_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSelectedService(option)}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                          selectedService === option
                            ? 'border-black bg-black text-white'
                            : 'border-black/10 bg-[#f5f5f7] text-black/75 hover:border-black/30'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="guest-name" className="block text-xs font-medium text-black/70">
                      Your name
                    </label>
                    <input
                      id="guest-name"
                      type="text"
                      required
                      value={guestName}
                      onChange={(event) => setGuestName(event.target.value)}
                      placeholder="Alex Morgan"
                      className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label htmlFor="guest-email" className="block text-xs font-medium text-black/70">
                      Email
                    </label>
                    <input
                      id="guest-email"
                      type="email"
                      required
                      value={guestEmail}
                      onChange={(event) => setGuestEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="preferred-window" className="block text-xs font-medium text-black/70">
                    Preferred window
                  </label>
                  <select
                    id="preferred-window"
                    value={preferredWindow}
                    onChange={(event) => setPreferredWindow(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-black"
                  >
                    <option>Weekday Morning</option>
                    <option>Weekday Afternoon</option>
                    <option>Saturday Morning</option>
                    <option>Saturday Afternoon</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="hair-notes" className="block text-xs font-medium text-black/70">
                    Hair goals or notes
                  </label>
                  <textarea
                    id="hair-notes"
                    rows={3}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Share your texture, inspiration, or any questions..."
                    className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setBookingOpen(false)}
                    className="rounded-full px-4 py-2.5 text-xs font-medium text-black/60 hover:text-black"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-black px-6 py-3 text-xs font-medium text-white transition-transform hover:scale-[1.02]"
                  >
                    Continue request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
