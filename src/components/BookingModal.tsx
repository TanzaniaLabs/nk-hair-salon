import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  BRAIDERS,
  SALON_EMAIL,
  SALON_NAME,
  SERVICES,
  type BraiderProfile,
  type ServiceItem,
  type TimeSlot,
} from '@/data/salon'

type BookingModalProps = {
  open: boolean
  serviceId: string
  braiderId: string
  slotId: string | null
  bookedSlotIds: string[]
  onSelectService: (id: string) => void
  onSelectBraider: (id: string) => void
  onSelectSlot: (id: string) => void
  onConfirmBooking: (slotId: string) => void
  onClose: () => void
}

function formatIcsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
}

export function BookingModal({
  open,
  serviceId,
  braiderId,
  slotId,
  bookedSlotIds,
  onSelectService,
  onSelectBraider,
  onSelectSlot,
  onConfirmBooking,
  onClose,
}: BookingModalProps) {
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [confirmedSlot, setConfirmedSlot] = useState<TimeSlot | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    setSubmitted(false)
    setConfirmedSlot(null)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!open) return null

  const activeService: ServiceItem =
    SERVICES.find((service) => service.id === serviceId) ?? SERVICES[0]
  const activeBraider: BraiderProfile =
    BRAIDERS.find((braider) => braider.id === braiderId) ?? BRAIDERS[0]
  const availableSlots = activeBraider.slots.filter(
    (slot) => slot.available && !bookedSlotIds.includes(slot.id),
  )
  const activeSlot: TimeSlot | undefined =
    availableSlots.find((slot) => slot.id === slotId) ?? availableSlots[0]
  const summarySlot = submitted ? (confirmedSlot ?? activeSlot) : activeSlot

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (activeSlot) {
      setConfirmedSlot(activeSlot)
      onSelectSlot(activeSlot.id)
      onConfirmBooking(activeSlot.id)
    }
    setSubmitted(true)
  }

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(
      `${SALON_NAME} Appointment Request — ${activeService.name}`,
    )
    const body = encodeURIComponent(
      [
        `Hello ${activeBraider.name} & ${SALON_NAME},`,
        ``,
        `Client: ${guestName || 'Not provided'}`,
        `Email: ${guestEmail || 'Not provided'}`,
        `Phone: ${guestPhone || 'Not provided'}`,
        `Service: ${activeService.name} (${activeService.durationMin} min · from $${activeService.priceFrom})`,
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
      `SUMMARY:${activeService.name} with ${activeBraider.name} — ${SALON_NAME}`,
      `DESCRIPTION:Service: ${activeService.name} (${activeService.durationMin} min, from $${activeService.priceFrom})\\nStylist: ${activeBraider.name}\\nEmail: ${activeBraider.email}`,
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="my-8 w-full max-w-xl rounded-[2rem] bg-white p-7 shadow-2xl md:p-9"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9a533e]">
              {SALON_NAME}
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
              Thank you{guestName ? `, ${guestName}` : ''}. Your reservation request for{' '}
              <span className="font-semibold text-black">{activeService.name}</span> with{' '}
              <span className="font-semibold text-black">{activeBraider.name}</span> is ready.
            </p>

            <div className="rounded-2xl bg-[#f5f5f7] p-5 text-xs leading-6 text-black/75">
              <p>
                <strong className="text-black">Service:</strong> {activeService.name} (
                {activeService.durationMin} min · from ${activeService.priceFrom})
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="modal-service" className="block text-xs font-medium text-black/70">
                  Service
                </label>
                <select
                  id="modal-service"
                  value={activeService.id}
                  onChange={(event) => onSelectService(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-black"
                >
                  {SERVICES.map((service) => (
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
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-black"
                >
                  {BRAIDERS.map((braider) => (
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
                  className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                />
              </div>
            </div>

            <div>
              <label htmlFor="hair-notes" className="block text-xs font-medium text-black/70">
                Length, color, or hair notes
              </label>
              <textarea
                id="hair-notes"
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Mid-back length, natural 1B, sensitive scalp..."
                className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-black"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-xs text-black/50">
                {activeService.durationMin} min · from ${activeService.priceFrom}
              </p>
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
                  className="rounded-full bg-black px-6 py-3 text-xs font-medium text-white transition-transform hover:scale-[1.02]"
                >
                  Confirm reservation
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
