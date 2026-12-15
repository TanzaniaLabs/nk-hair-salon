import { useEffect, useState } from 'react'
import { AdminDashboard } from '@/components/AdminDashboard'
import { BookingModal } from '@/components/BookingModal'
import {
  DEFAULT_SALON_STATE,
  STUDIO_PILLARS,
  type SalonState,
  type ServiceItem,
} from '@/data/salon'
import { calcDiscountedPrice, fetchPublicSalon, formatSocialUrl } from '@/lib/storage'

function getServiceCardStyle(tone: ServiceItem['tone'], isSelected: boolean) {
  const ring = isSelected ? ' ring-2 ring-[#9a533e] ring-offset-2 ring-offset-[#f5f5f7]' : ''
  if (tone === 'dark') {
    return `bg-[#09090b] text-white${ring}`
  }
  if (tone === 'light') {
    return `bg-white text-[#1d1d1f]${ring}`
  }
  return `bg-[#ead9c4] text-[#1d1d1f]${ring}`
}

function isAdminLocation() {
  return (
    window.location.pathname === '/admin' ||
    window.location.pathname.startsWith('/admin/') ||
    window.location.hash === '#admin'
  )
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isAdminLocation())
  const [salonState, setSalonState] = useState<SalonState>(DEFAULT_SALON_STATE)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    DEFAULT_SALON_STATE.services[0].id,
  )
  const [selectedBraiderId, setSelectedBraiderId] = useState<string>(
    DEFAULT_SALON_STATE.braiders[1].id,
  )
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [initialPromoCode, setInitialPromoCode] = useState('')

  useEffect(() => {
    const onPopState = () => setIsAdminRoute(isAdminLocation())
    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onPopState)
    }
  }, [])

  useEffect(() => {
    fetchPublicSalon().then((loaded) => {
      setSalonState(loaded)
    })
  }, [])

  const navigateTo = (path: '/' | '/admin') => {
    window.history.pushState({}, '', path)
    setIsAdminRoute(path === '/admin')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (isAdminRoute) {
    return (
      <AdminDashboard
        onStateUpdated={(updated) => setSalonState(updated)}
        onExitAdmin={() => navigateTo('/')}
      />
    )
  }

  const activeServices = salonState.services.filter((s) => s.active)
  const activeBraiders = salonState.braiders.filter((b) => b.active)
  const activeUpdates = salonState.updates.filter((u) => u.active)
  const activeDiscounts = salonState.discounts.filter((d) => d.active)
  const bannerOffer = activeDiscounts.find((d) => d.showBanner)
  const primaryOffer = activeDiscounts[0]

  const activeService =
    activeServices.find((item) => item.id === selectedServiceId) ??
    activeServices[0] ??
    salonState.services[0]
  const activeBraider =
    activeBraiders.find((item) => item.id === selectedBraiderId) ??
    activeBraiders[0] ??
    salonState.braiders[0]

  const openBooking = (opts?: {
    serviceId?: string
    braiderId?: string
    slotId?: string | null
    promoCode?: string
  }) => {
    if (opts?.serviceId) setSelectedServiceId(opts.serviceId)
    if (opts?.braiderId) setSelectedBraiderId(opts.braiderId)
    if (opts?.slotId !== undefined) setSelectedSlotId(opts.slotId)
    setInitialPromoCode(opts?.promoCode ?? primaryOffer?.code ?? '')
    setMobileMenuOpen(false)
    setBookingOpen(true)
  }

  const handleSelectBraider = (braiderId: string) => {
    setSelectedBraiderId(braiderId)
    setSelectedSlotId(null)
  }

  const handleSelectServiceCard = (serviceId: string) => {
    setSelectedServiceId(serviceId)
    const serviceName = salonState.services.find((s) => s.id === serviceId)?.name ?? ''
    const matchingBraider = activeBraiders.find((braider) =>
      braider.specialties.some(
        (spec) => spec.toLowerCase() === serviceName.toLowerCase(),
      ),
    )
    if (matchingBraider) {
      setSelectedBraiderId(matchingBraider.id)
      setSelectedSlotId(null)
    }
  }

  const socialItems = (
    [
      { key: 'instagram', label: 'Instagram', handle: salonState.socials.instagram },
      { key: 'tiktok', label: 'TikTok', handle: salonState.socials.tiktok },
      { key: 'facebook', label: 'Facebook', handle: salonState.socials.facebook },
      { key: 'youtube', label: 'YouTube', handle: salonState.socials.youtube },
    ] as const
  ).filter((item) => item.handle.trim().length > 0)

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

  const showTopStrip =
    !bannerDismissed && (salonState.holidayTheme.enabled || Boolean(bannerOffer))

  return (
    <main className="min-h-screen bg-white text-[#1d1d1f]">
      {showTopStrip && (
        <div
          className={`px-4 py-2 text-center text-xs ${
            salonState.holidayTheme.enabled
              ? salonState.holidayTheme.bannerBg
              : 'bg-[#17120f] text-white'
          }`}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {salonState.holidayTheme.enabled && (
              <span className="font-medium">
                <strong className="uppercase tracking-wider">{salonState.holidayTheme.badge}:</strong>{' '}
                {salonState.holidayTheme.headline}
              </span>
            )}
            {bannerOffer && (
              <button
                type="button"
                onClick={() => openBooking({ promoCode: bannerOffer.code })}
                className="rounded-full bg-white/15 px-3 py-0.5 font-semibold underline-offset-2 hover:bg-white/25"
              >
                {bannerOffer.bannerText} →
              </button>
            )}
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="opacity-70 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
          <a
            href="#"
            className="font-serif text-xl font-semibold tracking-[-0.04em] sm:text-2xl"
          >
            {salonState.studioInfo.salonName}
          </a>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
            <a href="#experience" className="text-xs text-black/70 transition-colors hover:text-black">
              Experience
            </a>
            <a href="#services" className="text-xs text-black/70 transition-colors hover:text-black">
              Services
            </a>
            <a href="#braiders" className="text-xs text-black/70 transition-colors hover:text-black">
              Braiders
            </a>
            <a href="#calendar" className="text-xs text-black/70 transition-colors hover:text-black">
              Calendar
            </a>
            <a href="#updates" className="text-xs text-black/70 transition-colors hover:text-black">
              Updates
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openBooking()}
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
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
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
              <a href="#experience" onClick={() => setMobileMenuOpen(false)} className="py-1">
                Experience
              </a>
              <a href="#services" onClick={() => setMobileMenuOpen(false)} className="py-1">
                Services
              </a>
              <a href="#braiders" onClick={() => setMobileMenuOpen(false)} className="py-1">
                Braiders
              </a>
              <a href="#calendar" onClick={() => setMobileMenuOpen(false)} className="py-1">
                Calendar
              </a>
              <a href="#updates" onClick={() => setMobileMenuOpen(false)} className="py-1">
                Updates & Offers
              </a>
              <button
                type="button"
                onClick={() => navigateTo('/admin')}
                className="py-1 text-left font-medium text-[#9a533e]"
              >
                Studio Admin
              </button>
            </div>
          </nav>
        )}
      </header>

      <section className="overflow-hidden px-5 pt-20 text-center md:pt-28">
        <p className="text-sm font-semibold tracking-wide text-[#9a533e]">
          {salonState.studioInfo.heroEyebrow}
        </p>
        <h1 className="mx-auto mt-5 max-w-5xl text-[clamp(3.6rem,9vw,7.8rem)] font-semibold leading-[0.94] tracking-[-0.05em]">
          Beautiful hair.
          <span className="block text-black/35">Completely you.</span>
        </h1>
        <p className="mx-auto mt-7 max-w-xl text-lg leading-7 text-black/55 md:text-xl">
          Personal care, expert technique, and styling that celebrates your natural beauty.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => openBooking()}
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

      <section id="experience" className="px-5 py-28 text-center md:py-36">
        <p className="text-sm font-semibold text-[#9a533e]">Designed around you</p>
        <h2 className="mx-auto mt-4 max-w-4xl text-5xl font-semibold leading-[0.98] tracking-[-0.045em] md:text-7xl">
          Less rush. More care.
          <span className="block text-black/35">Better hair.</span>
        </h2>
        <p className="mx-auto mt-7 max-w-2xl text-lg leading-7 text-black/55">
          Every visit starts with listening. We tailor the service, products, and finish to
          your texture, routine, and goals.
        </p>
      </section>

      <section id="services" className="bg-[#f5f5f7] px-5 py-24 md:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#9a533e]">Our services</p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.04em] md:text-6xl">
                Care, considered.
              </h2>
            </div>
            <div className="max-w-md space-y-2">
              <p className="text-sm leading-6 text-black/55 md:text-base">
                Select a service below to pair it with your preferred artist and open time slot.
              </p>
              {primaryOffer && (
                <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1 text-xs font-medium text-[#1b6f3d] shadow-xs">
                  <span>
                    {primaryOffer.title}: code <strong>{primaryOffer.code}</strong> (
                    {primaryOffer.type === 'percent'
                      ? `${primaryOffer.amount}% off`
                      : `$${primaryOffer.amount} off`}
                    )
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {activeServices.map((service) => {
              const isSelected = service.id === activeService?.id
              const isDark = service.tone === 'dark'
              const promoPrice = primaryOffer
                ? calcDiscountedPrice(service.priceFrom, primaryOffer)
                : service.priceFrom

              return (
                <article
                  key={service.id}
                  onClick={() => handleSelectServiceCard(service.id)}
                  className={`group flex min-h-[275px] cursor-pointer flex-col justify-between rounded-[2rem] p-8 transition-transform hover:-translate-y-0.5 md:p-9 ${getServiceCardStyle(service.tone, isSelected)}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-xs font-semibold ${
                          isDark ? 'text-white/45' : 'text-[#9a533e]'
                        }`}
                      >
                        {service.number}
                      </p>
                      {isSelected && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isDark ? 'bg-white/15 text-white' : 'bg-black text-white'
                          }`}
                        >
                          Selected
                        </span>
                      )}
                    </div>
                    <h3 className="mt-8 text-3xl font-semibold tracking-[-0.03em]">
                      {service.name}
                    </h3>
                    <p
                      className={`mt-4 text-sm leading-6 ${
                        isDark ? 'text-white/55' : 'text-black/55'
                      }`}
                    >
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-8 flex items-center justify-between gap-3">
                    <p
                      className={`text-xs font-medium ${
                        isDark ? 'text-white/75' : 'text-black/75'
                      }`}
                    >
                      {service.durationMin} min · from ${service.priceFrom}
                      {primaryOffer && promoPrice < service.priceFrom && (
                        <span
                          className={`ml-1.5 font-semibold ${
                            isDark ? 'text-[#89e0aa]' : 'text-[#1b6f3d]'
                          }`}
                        >
                          (${promoPrice} w/ {primaryOffer.code})
                        </span>
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        handleSelectServiceCard(service.id)
                        openBooking({ serviceId: service.id })
                      }}
                      className={`text-xs font-semibold transition-opacity group-hover:opacity-100 ${
                        isDark ? 'text-[#e4b89e]' : 'text-[#8b4b38]'
                      }`}
                    >
                      Book <span aria-hidden="true">›</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section id="braiders" className="px-5 py-24 md:py-32">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#9a533e]">Meet the artists</p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.04em] md:text-6xl">
                Crafted by specialists.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-black/55 md:text-base">
              Choose an artist to explore her specialties, direct contact, and live chair
              availability.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {activeBraiders.map((braider) => {
              const isSelected = braider.id === activeBraider?.id
              return (
                <article
                  key={braider.id}
                  className={`overflow-hidden rounded-[2rem] border bg-white transition-all ${
                    isSelected
                      ? 'border-black shadow-[0_20px_50px_rgba(29,29,31,0.08)]'
                      : 'border-black/[0.08] hover:border-black/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectBraider(braider.id)}
                    className="block w-full text-left"
                  >
                    <div
                      className={`flex h-72 items-end justify-center overflow-hidden px-6 pt-8 ${braider.backdropClass}`}
                    >
                      <img
                        src={braider.photoUrl || '/nk-mark.png'}
                        alt={`${braider.name} — ${braider.role}`}
                        className="h-56 w-auto object-contain transition-transform duration-300 hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-7">
                      <p className="text-xs font-semibold text-[#9a533e]">{braider.role}</p>
                      <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                        {braider.name}
                      </h3>
                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-black/55">
                        {braider.shortBio}
                      </p>
                      <p className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#8b4b38]">
                        {isSelected ? 'Viewing profile & availability' : 'Profile & availability'}{' '}
                        <span aria-hidden="true">›</span>
                      </p>
                    </div>
                  </button>
                </article>
              )
            })}
          </div>

          {activeBraider && (
            <article className="mt-10 grid overflow-hidden rounded-[2.25rem] border border-black/[0.08] bg-white shadow-[0_24px_70px_rgba(29,29,31,0.06)] md:grid-cols-12">
              <div
                className={`flex min-h-[320px] items-end justify-center px-8 pt-10 md:col-span-5 ${activeBraider.backdropClass}`}
              >
                <img
                  src={activeBraider.photoUrl || '/nk-mark.png'}
                  alt={activeBraider.name}
                  className="h-72 w-auto object-contain"
                />
              </div>

              <div className="flex flex-col justify-between p-8 md:col-span-7 md:p-12">
                <div>
                  <p className="text-sm font-semibold text-[#9a533e]">{activeBraider.role}</p>
                  <h3 className="mt-2 text-4xl font-semibold tracking-[-0.04em] md:text-5xl">
                    {activeBraider.name}
                  </h3>
                  <p className="mt-4 max-w-xl text-base leading-7 text-black/60">
                    {activeBraider.fullBio}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-2">
                    {activeBraider.specialties.map((specialty) => (
                      <span
                        key={specialty}
                        className="rounded-full bg-[#f5f5f7] px-3.5 py-1.5 text-xs font-medium text-black/80"
                      >
                        {specialty}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-8 border-t border-black/[0.08] pt-6">
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-xs">
                    <div>
                      <dt className="text-black/45">Phone</dt>
                      <dd className="mt-1 font-medium text-black">{activeBraider.phone}</dd>
                    </div>
                    <div>
                      <dt className="text-black/45">Email</dt>
                      <dd className="mt-1 font-medium text-black">
                        <a href={`mailto:${activeBraider.email}`} className="hover:underline">
                          {activeBraider.email}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-black/45">Social</dt>
                      <dd className="mt-1 font-medium text-black">{activeBraider.social}</dd>
                    </div>
                    <div>
                      <dt className="text-black/45">Salon</dt>
                      <dd className="mt-1 font-medium text-black">{activeBraider.studio}</dd>
                    </div>
                  </dl>

                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openBooking({ braiderId: activeBraider.id })}
                      className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white transition-transform hover:scale-[1.03]"
                    >
                      Book with {activeBraider.name.split(' ')[0]}
                    </button>
                    <a
                      href="#calendar"
                      className="text-xs font-medium text-[#8b4b38] hover:underline"
                    >
                      Jump to live times <span aria-hidden="true">›</span>
                    </a>
                  </div>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      <section id="calendar" className="border-t border-black/[0.06] bg-white px-5 py-24 md:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#9a533e]">Live calendar</p>
              <h2 className="mt-2 text-4xl font-semibold tracking-[-0.04em] md:text-5xl">
                Choose an available time.
              </h2>
              {activeService && (
                <p className="mt-3 text-sm text-black/55">
                  Selected service:{' '}
                  <span className="font-medium text-black">{activeService.name}</span> (
                  {activeService.durationMin} min · from ${activeService.priceFrom})
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Select artist calendar">
              {activeBraiders.map((braider) => {
                const isSelected = braider.id === activeBraider?.id
                return (
                  <button
                    key={braider.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectBraider(braider.id)}
                    className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-black text-white'
                        : 'bg-[#f5f5f7] text-black/70 hover:text-black'
                    }`}
                  >
                    {braider.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {(activeBraider?.slots ?? []).map((slot) => {
              const isBookedNow = salonState.bookedSlotIds.includes(slot.id)
              const isAvailable = slot.available && !isBookedNow
              const isSelected = selectedSlotId === slot.id

              if (!isAvailable) {
                return (
                  <div
                    key={slot.id}
                    aria-disabled="true"
                    className="rounded-2xl border border-black/[0.06] bg-[#f5f5f7] px-6 py-5 text-black/40"
                  >
                    <p className="text-xs font-medium">{slot.dateLabel}</p>
                    <p className="mt-1 text-lg font-semibold">{slot.timeLabel}</p>
                    <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium">
                      <span className="h-2 w-2 rounded-full bg-black/25" aria-hidden="true" />
                      {isBookedNow ? 'Reserved' : 'Busy'}
                    </p>
                  </div>
                )
              }

              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() =>
                    openBooking({
                      serviceId: activeService.id,
                      braiderId: activeBraider.id,
                      slotId: slot.id,
                    })
                  }
                  className={`rounded-2xl border px-6 py-5 text-left transition-all ${
                    isSelected
                      ? 'border-black bg-[#e7f7ec] shadow-sm'
                      : 'border-[#bfe8cb] bg-[#f2faf4] hover:-translate-y-0.5 hover:border-[#6cc088]'
                  }`}
                >
                  <p className="text-xs font-medium text-black/75">{slot.dateLabel}</p>
                  <p className="mt-1 text-lg font-semibold text-black">{slot.timeLabel}</p>
                  <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#1b6f3d]">
                    <span className="h-2 w-2 rounded-full bg-[#22a055]" aria-hidden="true" />
                    Free · Tap to book
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {(salonState.holidayTheme.enabled || activeDiscounts.length > 0 || activeUpdates.length > 0) && (
        <section id="updates" className="bg-[#f5f5f7] px-5 py-24 md:py-28">
          <div className="mx-auto max-w-6xl space-y-10">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-semibold text-[#9a533e]">Studio updates & offers</p>
                <h2 className="mt-3 text-4xl font-semibold tracking-[-0.04em] md:text-5xl">
                  Fresh from the salon.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-black/55">
                Seasonal wishes, opening specials, and studio announcements curated for our
                guests.
              </p>
            </div>

            {salonState.holidayTheme.enabled && (
              <div className={`rounded-[2rem] p-8 md:p-10 ${salonState.holidayTheme.bannerBg}`}>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] opacity-80">
                  {salonState.holidayTheme.badge}
                </p>
                <h3 className="mt-3 text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
                  {salonState.holidayTheme.headline}
                </h3>
                <p className="mt-3 max-w-2xl text-sm leading-6 opacity-85">
                  {salonState.holidayTheme.message}
                </p>
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {activeDiscounts.map((offer) => (
                <article
                  key={offer.id}
                  className="flex flex-col justify-between rounded-[2rem] bg-[#17120f] p-8 text-white"
                >
                  <div>
                    <span className="inline-block rounded-full bg-[#ead9c4] px-3 py-1 text-[11px] font-semibold text-[#7f4434]">
                      Promo · {offer.code}
                    </span>
                    <h3 className="mt-5 text-2xl font-semibold">{offer.title}</h3>
                    <p className="mt-3 text-sm leading-6 text-white/65">{offer.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openBooking({ promoCode: offer.code })}
                    className="mt-7 inline-flex items-center gap-1.5 text-xs font-semibold text-[#e4b89e] hover:text-white"
                  >
                    Apply {offer.code} & book <span aria-hidden="true">›</span>
                  </button>
                </article>
              ))}

              {activeUpdates.map((update) => (
                <article
                  key={update.id}
                  className="flex flex-col justify-between rounded-[2rem] bg-white p-8"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#9a533e]">
                      {update.tag} · {update.dateLabel}
                    </p>
                    <h3 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">
                      {update.title}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-black/60">{update.message}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="studio" className="bg-black px-5 py-28 text-center text-white md:py-36">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-semibold text-[#d39b7d]">
            The {salonState.studioInfo.salonName} standard
          </p>
          <h2 className="mt-5 text-[clamp(3.2rem,8vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.05em]">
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

      <section id="contact" className="px-5 py-28 text-center md:py-36">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-semibold text-[#9a533e]">Your next look starts here</p>
          <h2 className="mt-5 text-5xl font-semibold leading-[0.98] tracking-[-0.045em] md:text-7xl">
            Ready when you are.
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-7 text-black/50">
            {salonState.studioInfo.hours} · {salonState.studioInfo.address}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => openBooking()}
              className="rounded-full bg-black px-7 py-3.5 text-sm font-medium text-white transition-transform hover:scale-[1.03]"
            >
              Start a conversation
            </button>
            <a
              href={`mailto:${salonState.studioInfo.email}`}
              className="rounded-full border border-black/15 px-7 py-3.5 text-sm font-medium text-black transition-colors hover:border-black"
            >
              {salonState.studioInfo.email}
            </a>
          </div>

          {socialItems.length > 0 && (
            <div className="mt-12">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/40">
                Follow us
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                {socialItems.map((item) => (
                  <a
                    key={item.key}
                    href={formatSocialUrl(item.key, item.handle)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-4 py-2 text-xs font-medium text-black/80 transition-colors hover:bg-black hover:text-white"
                  >
                    <span>{item.label}</span>
                    <span className="opacity-65">{item.handle}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="border-t border-black/[0.08] px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-serif text-4xl font-semibold tracking-[-0.05em]">
              {salonState.studioInfo.salonName}
            </p>
            <p className="mt-2 text-xs text-black/45">{salonState.studioInfo.tagline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-black/50">
            <a href="#experience" className="hover:text-black">
              Experience
            </a>
            <a href="#services" className="hover:text-black">
              Services
            </a>
            <a href="#braiders" className="hover:text-black">
              Braiders
            </a>
            <a href="#calendar" className="hover:text-black">
              Calendar
            </a>
            <a href="#updates" className="hover:text-black">
              Updates
            </a>
            <button type="button" onClick={downloadLogo} className="hover:text-black">
              Download logo
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/admin')}
              className="font-medium text-[#9a533e] hover:underline"
            >
              Studio Admin
            </button>
            <span>© 2026 {salonState.studioInfo.salonName}</span>
          </div>
        </div>
      </footer>

      <BookingModal
        open={bookingOpen}
        salonName={salonState.studioInfo.salonName}
        services={salonState.services}
        braiders={salonState.braiders}
        discounts={salonState.discounts}
        serviceId={activeService?.id ?? ''}
        braiderId={activeBraider?.id ?? ''}
        slotId={selectedSlotId}
        bookedSlotIds={salonState.bookedSlotIds}
        initialPromoCode={initialPromoCode}
        onSelectService={(id) => setSelectedServiceId(id)}
        onSelectBraider={(id) => handleSelectBraider(id)}
        onSelectSlot={(id) => setSelectedSlotId(id)}
        onBookingCreated={(bookedIds) =>
          setSalonState((prev) => ({ ...prev, bookedSlotIds: bookedIds }))
        }
        onClose={() => setBookingOpen(false)}
      />
    </main>
  )
}
