import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  SALON_EMAIL,
  SALON_NAME,
  type BraiderProfile,
  type DiscountOffer,
  type ServiceItem,
  type TimeSlot,
} from '@/data/salon'
import { calcDiscountedPrice, createBooking } from '@/lib/storage'

type BookingModalProps = {
  open: boolean
  salonName: string
  services: ServiceItem[]
  braiders: BraiderProfile[]
  discounts: DiscountOffer[]
  serviceId: string
  braiderId: string
  slotId: string | null
  bookedSlotIds: string[]
  initialPromoCode?: string
  onSelectService: (id: string) => void
  onSelectBraider: (id: string) => void
  onSelectSlot: (id: string) => void
  onBookingCreated: (bookedSlotIds: string[]) => void
  onClose: () => void
}

function formatIcsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
}

export function BookingModal({
  open,
  salonName,
  services,
  braiders,
  discounts,
  serviceId,
  braiderId,
  slotId,
  bookedSlotIds,
  initialPromoCode = '',
  onSelectService,
  onSelectBraider,
  onSelectSlot,
  onBookingCreated,
  onClose,
}: BookingModalProps) {
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [promoCodeInput, setPromoCodeInput] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [confirmedSlot, setConfirmedSlot] = useState<TimeSlot | null>(null)
  const [confirmedFinalPrice, setConfirmedFinalPrice] = useState<number | null>(null)
  const [confirmedPromoCode, setConfirmedPromoCode] = useState<string>('')
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    setSubmitted(false)
    setConfirmedSlot(null)
    setConfirmedFinalPrice(null)
    setError(null)
    const activeDefaultOffer = discounts.find((d) => d.active)
    setPromoCodeInput(initialPromoCode || activeDefaultOffer?.code || '')

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, initialPromoCode, discounts])

  if (!open) return null

  const activeServices = services.filter((s) => s.active)
  const activeBraiders = braiders.filter((b) => b.active)

  const activeService: ServiceItem =
    activeServices.find((service) => service.id === serviceId) ?? activeServices[0] ?? services[0]
  const activeBraider: BraiderProfile =
    activeBraiders.find((braider) => braider.id === braiderId) ?? activeBraiders[0] ?? braiders[0]

  const availableSlots = (activeBraider?.slots ?? []).filter(
    (slot) => slot.available && !bookedSlotIds.includes(slot.id),
  )
  const activeSlot: TimeSlot | undefined =
    availableSlots.find((slot) => slot.id === slotId) ?? availableSlots[0]
  const summarySlot = submitted ? (confirmedSlot ?? activeSlot) : activeSlot

  const normalizedCode = promoCodeInput.trim().toUpperCase()
  const matchedOffer = discounts.find(
    (offer) => offer.active && offer.code.trim().toUpperCase() === normalizedCode,
  )
  const finalPrice = calcDiscountedPrice(activeService.priceFrom, matchedOffer)
  const displayFinalPrice = submitted && confirmedFinalPrice !== null ? confirmedFinalPrice : finalPrice

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!activeService || !activeBraider) return
    setSubmitting(true)
    setError(null)
    try {
      const result = await createBooking({
        serviceId: activeService.id,
        serviceName: activeService.name,
        originalPrice: activeService.priceFrom,
        finalPrice,
        promoCode: matchedOffer ? matchedOffer.code : undefined,
        durationMin: activeService.durationMin,
        braiderId: activeBraider.id,
        braiderName: activeBraider.name,
        slotId: activeSlot?.id ?? '',
        dateLabel: activeSlot?.dateLabel ?? 'Flexible date',
        timeLabel: activeSlot?.timeLabel ?? 'Next available',
        isoStart: activeSlot?.isoStart ?? new Date().toISOString(),
        clientName: guestName.trim(),
        clientEmail: guestEmail.trim(),
        clientPhone: guestPhone.trim(),
        notes: notes.trim(),
      })

      if (activeSlot) {
        setConfirmedSlot(activeSlot)
        onSelectSlot(activeSlot.id)
      }
      setConfirmedFinalPrice(finalPrice)
      setConfirmedPromoCode(matchedOffer ? matchedOffer.code : '')
      onBookingCreated(result.bookedSlotIds)
      setSubmitted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save booking right now.')
    } finally {
      setSubmitting(false)
    }
  }

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(
      `${salonName || SALON_NAME} Appointment Request — ${activeService.name}`,
    )
    const body = encodeURIComponent(
      [
        `Hello ${activeBraider.name} & ${salonName || SALON_NAME},`,
        ``,
        `Client: ${guestName || 'Not provided'}`,
        `Email: ${guestEmail || 'Not provided'}`,
        `Phone: ${guestPhone || 'Not provided'}`,
        `Service: ${activeService.name} (${activeService.durationMin} min · from $${displayFinalPrice}${confirmedPromoCode ? ` with ${confirmedPromoCode}` : ''})`,
        `Stylist: ${activeBraider.name} (${activeBraider.role})`,
        `Requested Time: ${summarySlot ? `${summarySlot.dateLabel} at ${summarySlot.timeLabel}` : 'Next available'}`,
        `Notes: ${notes || 'None'}`,
      ].join('\n'),
    )
    return `mailto:${activeBraider.email || SALON_EMAIL}?subject=${subject}&body=${body}`
  }

  const downloadCalendarInvite = () => {
    if (!summarySlot) return
    const start = new Date(summarySlot.isoStart)
    const end = new Date(start.getTime() + activeService.durationMin * 60_000)

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//NK HAIR SALON//Booking//EN',
      'BEGIN:VEVENT',
      `UID:${summarySlot.id}-${Date.now()}@nkhairsalon.com`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(start)}`,
      `DTEND:${formatIcsDate(end)}`,
      `SUMMARY:${activeService.name} with ${activeBraider.name} — ${salonName || SALON_NAME}`,
      `DESCRIPTION:Service: ${activeService.name} (${activeService.durationMin} min, from $${displayFinalPrice})\\nStylist: ${activeBraider.name}\\nEmail: ${activeBraider.email}`,
      `LOCATION:${activeBraider.studio}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `nk-hair-salon-${activeService.id}.ics`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-white p-6 shadow-2xl sm:my-8 sm:rounded-[2rem] md:p-9"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9a533e]">
              {salonName || SALON_NAME}
            </p>
            <h2
              id="booking-modal-title"
              className="mt-2 text-3xl font-semibold tracking-[-0.03em]"
            >
              {submitted ? 'Chair reserved.' : 'Reserve your chair.'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-black/60 hover:text-black"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
            >
              <path strokeLinecap="round" d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 space-y-5">
            <p className="text-sm leading-6 text-black/65">
              Thank you{guestName ? `, ${guestName}` : ''}. Your reservation for{' '}
              <span className="font-semibold text-black">{activeService.name}</span> with{' '}
              <span className="font-semibold text-black">{activeBraider.name}</span> has been
              recorded for our studio team.
            </p>

            <div className="rounded-2xl bg-[#f5f5f7] p-5 text-xs leading-6 text-black/75">
              <p>
                <strong className="text-black">Service:</strong> {activeService.name} (
                {activeService.durationMin} min · from ${displayFinalPrice}
                {confirmedPromoCode ? ` · Promo ${confirmedPromoCode} applied` : ''})
              </p>
              <p>
                <strong className="text-black">Artist:</strong> {activeBraider.name} (
                {activeBraider.role})
              </p>
              <p>
                <strong className="text-black">Time:</strong>{' '}
                {summarySlot
                  ? `${summarySlot.dateLabel} · ${summarySlot.timeLabel}`
                  : 'Next available'}
              </p>
              <p>
                <strong className="text-black">Location:</strong> {activeBraider.studio}
              </p>
              {notes && (
                <p>
                  <strong className="text-black">Notes:</strong> {notes}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={buildMailtoHref()}
                className="rounded-full bg-black px-6 py-3 text-xs font-medium text-white transition-transform hover:scale-[1.02]"
              >
                Send to {activeBraider.name.split(' ')[0]}
              </a>
              {summarySlot && (
                <button
                  type="button"
                  onClick={downloadCalendarInvite}
                  className="rounded-full border border-black/15 px-5 py-3 text-xs font-medium text-black hover:border-black"
                >
                  Add to Calendar (.ics)
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="ml-auto rounded-full px-4 py-2.5 text-xs font-medium text-black/60 hover:text-black"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="modal-service" className="block text-xs font-medium text-black/70">
                  Service
                </label>
                <select
                  id="modal-service"
                  value={activeService.id}
                  onChange={(event) => onSelectService(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-base outline-none focus:border-black sm:text-sm"
                >
                  {activeServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} · from ${service.priceFrom}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="modal-braider" className="block text-xs font-medium text-black/70">
                  Artist
                </label>
                <select
                  id="modal-braider"
                  value={activeBraider.id}
                  onChange={(event) => onSelectBraider(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-base outline-none focus:border-black sm:text-sm"
                >
                  {activeBraiders.map((braider) => (
                    <option key={braider.id} value={braider.id}>
                      {braider.name} ({braider.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-black/70">
                Available times for {activeBraider.name}
              </span>
              {availableSlots.length === 0 ? (
                <p className="mt-2 rounded-xl bg-[#f5f5f7] px-3.5 py-3 text-xs text-black/60">
                  All listed slots for {activeBraider.name} are currently booked. Submit your
                  request and our concierge will match the next opening.
                </p>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {availableSlots.map((slot) => {
                    const isSelected = activeSlot?.id === slot.id
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => onSelectSlot(slot.id)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                          isSelected
                            ? 'border-black bg-black text-white'
                            : 'border-[#bfe8cb] bg-[#f2faf4] text-black hover:border-[#6cc088]'
                        }`}
                      >
                        <span className="block font-medium">{slot.dateLabel}</span>
                        <span className={isSelected ? 'text-white/80' : 'text-black/65'}>
                          {slot.timeLabel}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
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
                  placeholder="Jordan Taylor"
                  className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-base outline-none focus:border-black sm:text-sm"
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
                  className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-base outline-none focus:border-black sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="guest-phone" className="block text-xs font-medium text-black/70">
                  Phone
                </label>
                <input
                  id="guest-phone"
                  type="tel"
                  value={guestPhone}
                  onChange={(event) => setGuestPhone(event.target.value)}
                  placeholder="(404) 555-0199"
                  className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-base outline-none focus:border-black sm:text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="promo-code" className="block text-xs font-medium text-black/70">
                  Discount / Promo code
                </label>
                <input
                  id="promo-code"
                  type="text"
                  value={promoCodeInput}
                  onChange={(event) => setPromoCodeInput(event.target.value)}
                  placeholder="e.g. NKOPEN20"
                  className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-base uppercase outline-none focus:border-black sm:text-sm"
                />
                {matchedOffer && (
                  <p className="mt-1 text-[11px] font-medium text-[#1b6f3d]">
                    {matchedOffer.title} applied (
                    {matchedOffer.type === 'percent'
                      ? `${matchedOffer.amount}% off`
                      : `$${matchedOffer.amount} off`}
                    )
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="hair-notes" className="block text-xs font-medium text-black/70">
                  Length, color, or hair notes
                </label>
                <input
                  id="hair-notes"
                  type="text"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Mid-back length, natural 1B..."
                  className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-base outline-none focus:border-black sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <div className="text-xs text-black/60">
                <span>{activeService.durationMin} min · </span>
                {matchedOffer ? (
                  <>
                    <span className="line-through text-black/35">${activeService.priceFrom}</span>{' '}
                    <span className="font-semibold text-[#1b6f3d]">from ${finalPrice}</span>
                  </>
                ) : (
                  <span className="font-semibold text-black">from ${activeService.priceFrom}</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full px-4 py-2.5 text-xs font-medium text-black/60 hover:text-black"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-black px-6 py-3 text-xs font-medium text-white transition-transform hover:scale-[1.02] disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Confirm reservation'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
