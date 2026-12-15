import { useEffect, useRef, useState } from 'react'
import { AdminDashboard } from '@/components/AdminDashboard'
import { BookingModal } from '@/components/BookingModal'
import { BraiderPortalModal } from '@/components/BraiderPortalModal'
import { ShopBagModal, type BagLine } from '@/components/ShopBagModal'
import {
  DEFAULT_SALON_STATE,
  SHOP_CATEGORIES,
  STUDIO_PILLARS,
  type SalonState,
  type ServiceItem,
  type ShopProduct,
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
  const [portalOpen, setPortalOpen] = useState(false)
  const [galleryFilter, setGalleryFilter] = useState('All')
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string
    title: string
    caption: string
    braiderId?: string
  } | null>(null)
  const [videoPaused, setVideoPaused] = useState(false)
  const heroVideoRef = useRef<HTMLVideoElement | null>(null)
  const [bag, setBag] = useState<BagLine[]>([])
  const [bagOpen, setBagOpen] = useState(false)
  const [shopCategory, setShopCategory] = useState<string>('All')
  const [addedProductId, setAddedProductId] = useState<string | null>(null)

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

  const showTopStrip =
    !bannerDismissed && (salonState.holidayTheme.enabled || Boolean(bannerOffer))

  return (
    <main className="min-h-screen overflow-x-clip bg-white text-[#1d1d1f]">
      {showTopStrip && (
        <div
          className={`relative px-10 py-2.5 text-center text-xs sm:px-4 ${
            salonState.holidayTheme.enabled
              ? salonState.holidayTheme.bannerBg
              : 'bg-[#17120f] text-white'
          }`}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
            {salonState.holidayTheme.enabled && (
              <span className="font-medium leading-relaxed">
                <strong className="uppercase tracking-wider">{salonState.holidayTheme.badge}:</strong>{' '}
                {salonState.holidayTheme.headline}
              </span>
            )}
            {bannerOffer && (
              <button
                type="button"
                onClick={() => openBooking({ promoCode: bannerOffer.code })}
                className="rounded-full bg-white/15 px-3 py-1 font-semibold underline-offset-2 hover:bg-white/25"
              >
                {bannerOffer.bannerText} →
              </button>
            )}
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full opacity-75 hover:opacity-100 sm:static sm:h-auto sm:w-auto"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
          <a
            href="#"
            className="inline-flex items-center gap-2 whitespace-nowrap font-serif text-base font-semibold tracking-[-0.04em] sm:gap-2.5 sm:text-2xl"
          >
            <img
              src="/nk-mark.png"
              alt="NK HAIR SALON logo"
              className="h-8 w-8 shrink-0 rounded-full bg-[#f5efe8] object-contain p-0.5 sm:h-9 sm:w-9"
            />
            <span>{salonState.studioInfo.salonName}</span>
          </a>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
            {(salonState.gallery?.length ?? 0) > 0 && (
              <a href="#gallery" className="text-xs font-medium text-black/80 transition-colors hover:text-black">
                Our work
              </a>
            )}
            <a href="#experience" className="text-xs text-black/70 transition-colors hover:text-black">
              Experience
            </a>
            <a href="#services" className="text-xs text-black/70 transition-colors hover:text-black">
              Services
            </a>
            <a href="#shop" className="text-xs text-black/70 transition-colors hover:text-black">
              Shop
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
            {bag.length > 0 && (
              <button
                type="button"
                onClick={() => setBagOpen(true)}
                className="hidden items-center gap-1.5 rounded-full border border-black/15 bg-black/[0.03] px-3.5 py-2 text-xs font-medium text-black transition-colors hover:bg-black hover:text-white md:inline-flex"
              >
                Bag ({bag.reduce((sum, item) => sum + item.quantity, 0)})
              </button>
            )}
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
            className="border-t border-black/[0.06] bg-white/95 px-5 py-3 md:hidden"
          >
            <div className="flex flex-col text-sm text-black/80">
              {(salonState.gallery?.length ?? 0) > 0 && (
                <a
                  href="#gallery"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center border-b border-black/[0.04] font-medium text-black"
                >
                  Our work
                </a>
              )}
              <a
                href="#experience"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center border-b border-black/[0.04]"
              >
                Experience
              </a>
              <a
                href="#services"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center border-b border-black/[0.04]"
              >
                Services
              </a>
              <a
                href="#shop"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center border-b border-black/[0.04]"
              >
                Women&apos;s Shop
              </a>
              <a
                href="#braiders"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center border-b border-black/[0.04]"
              >
                Braiders
              </a>
              <a
                href="#calendar"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center border-b border-black/[0.04]"
              >
                Calendar
              </a>
              <a
                href="#updates"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center border-b border-black/[0.04]"
              >
                Updates & Offers
              </a>
              <button
                type="button"
                onClick={() => navigateTo('/admin')}
                className="flex min-h-[44px] items-center text-left font-medium text-[#9a533e]"
              >
                Studio Admin
              </button>
            </div>
          </nav>
        )}
      </header>

      <section className="overflow-hidden px-5 pt-12 text-center sm:pt-20 md:pt-28">
        <p className="text-xs font-semibold tracking-wide text-[#9a533e] sm:text-sm">
          {salonState.studioInfo.heroEyebrow}
        </p>
        <h1 className="mx-auto mt-4 max-w-5xl text-[clamp(2.65rem,9vw,7.8rem)] font-semibold leading-[0.95] tracking-[-0.045em] sm:mt-5">
          Beautiful hair.
          <span className="block text-black/35">Completely you.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-black/55 sm:mt-7 sm:text-lg md:text-xl">
          Personal care, expert technique, and styling that celebrates your natural beauty.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-4 sm:mt-9 sm:gap-5">
          <button
            type="button"
            onClick={() => openBooking()}
            className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-transform hover:scale-[1.03]"
          >
            Reserve your chair
          </button>
          <a href="#services" className="py-2 text-sm font-medium text-[#8b4b38] hover:underline">
            Explore services <span aria-hidden="true">›</span>
          </a>
        </div>

        <div className="relative mx-auto mt-10 flex min-h-[370px] max-w-6xl items-center justify-center overflow-hidden rounded-[1.75rem] bg-[radial-gradient(circle_at_50%_40%,#fffaf2_0%,#ead9c4_48%,#c88d72_100%)] px-5 sm:mt-16 sm:min-h-[520px] sm:rounded-[2.5rem] sm:px-6 md:min-h-[650px]">
          {salonState.heroVideo?.enabled && salonState.heroVideo.url ? (
            <>
              <video
                ref={heroVideoRef}
                src={salonState.heroVideo.url}
                poster={salonState.heroVideo.posterUrl}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/20" />
              <button
                type="button"
                onClick={() => {
                  const vid = heroVideoRef.current
                  if (!vid) return
                  if (vid.paused) {
                    vid.play().catch(() => null)
                    setVideoPaused(false)
                  } else {
                    vid.pause()
                    setVideoPaused(true)
                  }
                }}
                aria-label={videoPaused ? 'Play background video' : 'Pause background video'}
                className="absolute top-4 right-4 z-20 rounded-full border border-white/30 bg-black/40 px-3.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-md hover:bg-black/60 sm:top-6 sm:right-6"
              >
                {videoPaused ? 'Play reel' : 'Pause reel'}
              </button>

              {salonState.heroVideo.overlayStyle === 'none' ? null : salonState.heroVideo.overlayStyle === 'card' ? (
                <div className="relative z-10 flex min-h-[295px] w-full max-w-[320px] flex-col items-center justify-center rounded-[2rem] border border-white/50 bg-white/65 px-6 py-6 shadow-[0_30px_90px_rgba(0,0,0,0.28)] backdrop-blur-xl sm:min-h-[430px] sm:max-w-[390px] sm:rounded-[2.75rem] sm:px-8">
                  <img
                    src="/nk-mark.png"
                    alt="NK HAIR SALON illustrated profile"
                    className="h-40 w-auto object-contain sm:h-56 md:h-64"
                  />
                  <p className="mt-5 font-serif text-5xl font-medium tracking-[-0.07em] sm:mt-7 sm:text-7xl">
                    NK
                  </p>
                  <p className="mt-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-black/65 sm:mt-2 sm:text-[0.65rem]">
                    hair salon
                  </p>
                </div>
              ) : (
                <div className="relative z-10 mt-auto mb-5 mr-auto flex items-center gap-3 rounded-2xl border border-white/25 bg-black/45 px-4 py-2.5 text-left text-white backdrop-blur-md sm:mb-7 sm:ml-2">
                  <div>
                    <p className="font-serif text-xl font-medium tracking-[-0.04em] sm:text-2xl">
                      {salonState.studioInfo.salonName}
                    </p>
                    <p className="text-[11px] text-white/75">
                      {salonState.heroVideo.headline || 'Crafted in our chairs.'}
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="absolute top-[-22%] left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-white/40 blur-3xl sm:h-[540px] sm:w-[540px]" />
              <div className="relative flex min-h-[295px] w-full max-w-[320px] flex-col items-center justify-center rounded-[2rem] border border-white/60 bg-white/55 px-6 py-6 shadow-[0_30px_90px_rgba(57,35,25,0.18)] backdrop-blur-xl sm:min-h-[430px] sm:max-w-[390px] sm:rounded-[2.75rem] sm:px-8">
                <img
                  src="/nk-mark.png"
                  alt="NK HAIR SALON illustrated profile"
                  className="h-40 w-auto object-contain sm:h-56 md:h-64"
                />
                <p className="mt-5 font-serif text-5xl font-medium tracking-[-0.07em] sm:mt-7 sm:text-7xl">
                  NK
                </p>
                <p className="mt-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-black/55 sm:mt-2 sm:text-[0.65rem]">
                  hair salon
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {(salonState.gallery?.length ?? 0) > 0 && (() => {
        const filteredGallery = salonState.gallery.filter(
          (g) => galleryFilter === 'All' || g.category === galleryFilter,
        )
        return (
          <section id="gallery" className="bg-white px-5 pt-16 pb-8 sm:pt-24 sm:pb-12">
            <div className="mx-auto max-w-6xl">
              <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
                <div>
                  <p className="text-sm font-semibold text-[#9a533e]">Our work</p>
                  <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:mt-3 sm:text-4xl md:text-5xl">
                    Crafted in the chair.
                  </h2>
                </div>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {['All', ...new Set(salonState.gallery.map((g) => g.category))].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGalleryFilter(cat)}
                      className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                        galleryFilter === cat
                          ? 'bg-black text-white'
                          : 'bg-[#f5f5f7] text-black/70 hover:text-black'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredGallery.length === 1 ? (
                <article className="mt-8 grid overflow-hidden rounded-[1.75rem] border border-black/[0.08] bg-[#f5f5f7] shadow-sm sm:rounded-[2.25rem] md:grid-cols-12">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxPhoto({
                        url: filteredGallery[0].url,
                        title: filteredGallery[0].title,
                        caption: filteredGallery[0].caption,
                      })
                    }
                    className="overflow-hidden bg-black/5 md:col-span-7"
                  >
                    <img
                      src={filteredGallery[0].url}
                      alt={filteredGallery[0].title}
                      className="h-72 w-full object-cover transition-transform duration-300 hover:scale-[1.02] sm:h-96"
                    />
                  </button>
                  <div className="flex flex-col justify-between p-6 sm:p-10 md:col-span-5">
                    <div>
                      <p className="text-xs font-semibold text-[#9a533e]">
                        {filteredGallery[0].category}
                      </p>
                      <h3 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                        {filteredGallery[0].title}
                      </h3>
                      <p className="mt-3 text-sm leading-6 text-black/60">
                        {filteredGallery[0].caption}
                      </p>
                    </div>
                    <div className="mt-7 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => openBooking()}
                        className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white transition-transform hover:scale-[1.03]"
                      >
                        Book this look
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            url: filteredGallery[0].url,
                            title: filteredGallery[0].title,
                            caption: filteredGallery[0].caption,
                          })
                        }
                        className="text-xs font-medium text-[#8b4b38] hover:underline"
                      >
                        View full photo ›
                      </button>
                    </div>
                  </div>
                </article>
              ) : (
                <div
                  className={`mt-8 grid gap-4 ${
                    filteredGallery.length === 2
                      ? 'sm:grid-cols-2'
                      : 'sm:grid-cols-2 lg:grid-cols-3'
                  }`}
                >
                  {filteredGallery.map((photo) => (
                    <article
                      key={photo.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-[1.75rem] border border-black/[0.08] bg-white transition-all hover:shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            url: photo.url,
                            title: photo.title,
                            caption: photo.caption,
                          })
                        }
                        className="block w-full text-left"
                      >
                        <div className="overflow-hidden bg-[#f5f5f7]">
                          <img
                            src={photo.url}
                            alt={photo.title}
                            className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="px-5 pt-5 pb-3">
                          <p className="text-[11px] font-semibold text-[#9a533e]">
                            {photo.category}
                          </p>
                          <h3 className="mt-1 text-lg font-semibold">{photo.title}</h3>
                          <p className="mt-1 text-xs text-black/55">{photo.caption}</p>
                        </div>
                      </button>
                      <div className="px-5 pb-5">
                        <button
                          type="button"
                          onClick={() => openBooking()}
                          className="text-xs font-semibold text-[#8b4b38] hover:underline"
                        >
                          Book this look <span aria-hidden="true">›</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )
      })()}

      <section id="experience" className="px-5 py-16 text-center sm:py-24 md:py-36">
        <p className="text-sm font-semibold text-[#9a533e]">Designed around you</p>
        <h2 className="mx-auto mt-3 max-w-4xl text-4xl font-semibold leading-[0.98] tracking-[-0.04em] sm:mt-4 sm:text-5xl md:text-7xl">
          Less rush. More care.
          <span className="block text-black/35">Better hair.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-black/55 sm:mt-7 sm:text-lg">
          Every visit starts with listening. We tailor the service, products, and finish to
          your texture, routine, and goals.
        </p>
      </section>

      <section id="services" className="bg-[#f5f5f7] px-5 py-16 sm:py-24 md:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:mb-12 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#9a533e]">Our services</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:mt-3 sm:text-4xl md:text-6xl">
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
                  className={`group flex min-h-[220px] cursor-pointer flex-col justify-between rounded-[1.75rem] p-6 transition-transform hover:-translate-y-0.5 sm:min-h-[275px] sm:rounded-[2rem] sm:p-8 md:p-9 ${getServiceCardStyle(service.tone, isSelected)}`}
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
                    <h3 className="mt-5 text-2xl font-semibold tracking-[-0.03em] sm:mt-8 sm:text-3xl">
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

      {(() => {
        const activeProducts = (salonState.products || []).filter((item) => item.active)
        if (activeProducts.length === 0) return null
        const bagTotalCount = bag.reduce((sum, item) => sum + item.quantity, 0)
        const bagSubtotal = bag.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
        const filteredProducts =
          shopCategory === 'All'
            ? activeProducts
            : activeProducts.filter((item) => item.category === shopCategory)

        const addToBag = (product: ShopProduct, openDrawer = false) => {
          if (product.stockStatus === 'sold-out') return
          setBag((prev) => {
            const existing = prev.find((line) => line.product.id === product.id)
            if (existing) {
              return prev.map((line) =>
                line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line,
              )
            }
            return [...prev, { product, quantity: 1 }]
          })
          setAddedProductId(product.id)
          window.setTimeout(() => {
            setAddedProductId((curr) => (curr === product.id ? null : curr))
          }, 1600)
          if (openDrawer) setBagOpen(true)
        }

        return (
          <section
            id="shop"
            className="border-t border-black/[0.05] bg-[#f7f4f0] px-5 py-16 sm:py-24 md:py-28"
          >
            <div className="mx-auto max-w-[1100px]">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <div>
                  <div className="text-xs font-medium tracking-[0.04em] text-[#b4533c]">
                    NK Women&apos;s Boutique
                  </div>
                  <h2 className="mt-3 text-[clamp(30px,4vw,46px)] font-semibold tracking-[-0.03em] leading-[1.1] text-black">
                    Hair extensions, wigs, handbags &amp; hair products.
                  </h2>
                  <p className="mt-3 max-w-[540px] text-[15px] leading-[1.6] text-black/65">
                    Curated exclusively for women — raw bundling extensions, HD lace wigs, boutique handbags, accessories, shampoos, moisturizing lotions, and braiding gels available for in-store pickup only.
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setBagOpen(true)}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-black px-5 py-2.5 text-xs font-medium text-white transition-transform hover:scale-[1.02]"
                  >
                    <span>Shopping Bag</span>
                    <span className="whitespace-nowrap rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                      {bagTotalCount} {bagTotalCount === 1 ? 'item' : 'items'} · ${bagSubtotal}
                    </span>
                  </button>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-2">
                {['All', ...SHOP_CATEGORIES].map((cat) => {
                  const count =
                    cat === 'All'
                      ? activeProducts.length
                      : activeProducts.filter((item) => item.category === cat).length
                  if (cat !== 'All' && count === 0) return null
                  const active = shopCategory === cat
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setShopCategory(cat)}
                      className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-black text-white'
                          : 'border border-black/10 bg-white text-black/70 hover:text-black'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  )
                })}
              </div>

              <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {filteredProducts.map((product) => {
                  const soldOut = product.stockStatus === 'sold-out'
                  const lowStock = product.stockStatus === 'low-stock'
                  const justAdded = addedProductId === product.id
                  const bgTone =
                    product.category === 'Wigs'
                      ? 'from-[#2a211c] to-[#171311] text-white'
                      : product.category === 'Handbags'
                        ? 'from-[#d9b99b] to-[#b58d6b] text-[#1a1410]'
                        : product.category === 'Hair Extensions'
                          ? 'from-[#efe4d8] to-[#dcc6b0] text-[#1a1410]'
                          : product.category === 'Accessories'
                            ? 'from-[#f4dcd6] to-[#e4bbb2] text-[#1a1410]'
                            : 'from-[#e5ebe3] to-[#cad7c6] text-[#1a1410]'

                  return (
                    <article
                      key={product.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-[22px] border border-black/[0.06] bg-white transition-transform hover:-translate-y-1"
                    >
                      <div>
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/5">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div
                              className={`flex h-full w-full flex-col justify-end bg-gradient-to-br p-5 pt-12 ${bgTone}`}
                            >
                              <div className="font-serif text-xl italic leading-tight opacity-90">
                                {product.name}
                              </div>
                            </div>
                          )}

                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-medium text-black shadow-sm">
                              {product.category}
                            </span>
                            {product.tag && (
                              <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-medium text-white shadow-sm">
                                {product.tag}
                              </span>
                            )}
                          </div>

                          {soldOut ? (
                            <span className="absolute right-3 bottom-3 rounded-full bg-black/80 px-2.5 py-0.5 text-[10px] font-medium text-white">
                              Sold out
                            </span>
                          ) : lowStock ? (
                            <span className="absolute right-3 bottom-3 rounded-full bg-[#b4533c] px-2.5 py-0.5 text-[10px] font-medium text-white">
                              Low stock
                            </span>
                          ) : null}
                        </div>

                        <div className="p-5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-base font-semibold leading-snug text-black">
                              {product.name}
                            </h3>
                            <span className="shrink-0 text-sm font-semibold text-black">
                              ${product.price}
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-3 text-xs leading-[1.6] text-black/60">
                            {product.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 border-t border-black/[0.05] px-5 py-3.5">
                        <button
                          type="button"
                          disabled={soldOut}
                          onClick={() => addToBag(product, false)}
                          className={`min-h-[38px] flex-1 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                            soldOut
                              ? 'cursor-not-allowed bg-black/10 text-black/40'
                              : justAdded
                                ? 'bg-emerald-700 text-white'
                                : 'bg-black text-white hover:bg-black/85'
                          }`}
                        >
                          {soldOut ? 'Sold out' : justAdded ? 'Added to bag ✓' : 'Add to bag'}
                        </button>
                        {!soldOut && (
                          <button
                            type="button"
                            onClick={() => addToBag(product, true)}
                            className="min-h-[38px] rounded-full border border-black/15 px-3 py-2 text-xs font-medium text-black/75 hover:bg-black hover:text-white"
                          >
                            Order
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          </section>
        )
      })()}

      <section id="braiders" className="px-5 py-16 sm:py-24 md:py-32">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:mb-12 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#9a533e]">Meet the artists</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:mt-3 sm:text-4xl md:text-6xl">
                Crafted by specialists.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-black/55 md:text-base">
              Choose an artist to explore her specialties, direct contact, and live chair
              availability.
            </p>
          </div>

          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
            {activeBraiders.map((braider) => {
              const isSelected = braider.id === activeBraider?.id
              return (
                <article
                  key={braider.id}
                  className={`min-w-[78%] snap-center overflow-hidden rounded-[1.75rem] border bg-white transition-all sm:min-w-[56%] sm:rounded-[2rem] md:min-w-0 ${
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
                      className={`flex h-56 items-end justify-center overflow-hidden sm:h-72 ${
                        braider.photoUrl ? '' : 'px-6 pt-6 sm:pt-8'
                      } ${braider.backdropClass}`}
                    >
                      <img
                        src={braider.photoUrl || '/nk-mark.png'}
                        alt={`${braider.name} — ${braider.role}`}
                        className={
                          braider.photoUrl
                            ? 'h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]'
                            : 'h-44 w-auto object-contain transition-transform duration-300 hover:scale-[1.03] sm:h-56'
                        }
                      />
                    </div>
                    <div className="p-5 sm:p-7">
                      <p className="text-xs font-semibold text-[#9a533e]">{braider.role}</p>
                      <h3 className="mt-1.5 text-xl font-semibold tracking-[-0.03em] sm:mt-2 sm:text-2xl">
                        {braider.name}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-black/55 sm:mt-3">
                        {braider.shortBio}
                      </p>
                      <p className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#8b4b38] sm:mt-5">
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
            <article className="mt-8 grid overflow-hidden rounded-[1.75rem] border border-black/[0.08] bg-white shadow-[0_24px_70px_rgba(29,29,31,0.06)] sm:mt-10 sm:rounded-[2.25rem] md:grid-cols-12">
              <div
                className={`flex min-h-[240px] items-end justify-center overflow-hidden sm:min-h-[320px] md:col-span-5 ${
                  activeBraider.photoUrl ? '' : 'px-6 pt-8 sm:px-8 sm:pt-10'
                } ${activeBraider.backdropClass}`}
              >
                <img
                  src={activeBraider.photoUrl || '/nk-mark.png'}
                  alt={activeBraider.name}
                  className={
                    activeBraider.photoUrl
                      ? 'h-72 w-full object-cover md:h-full'
                      : 'h-52 w-auto object-contain sm:h-72'
                  }
                />
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7 md:p-12">
                <div>
                  <p className="text-sm font-semibold text-[#9a533e]">{activeBraider.role}</p>
                  <h3 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl md:text-5xl">
                    {activeBraider.name}
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-black/60 sm:mt-4 sm:text-base sm:leading-7">
                    {activeBraider.fullBio}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2 sm:mt-6">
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

                <div className="mt-7 border-t border-black/[0.08] pt-5 sm:mt-8 sm:pt-6">
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-4 text-xs sm:grid-cols-2">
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
                    <button
                      type="button"
                      onClick={() => setPortalOpen(true)}
                      className="ml-auto text-xs font-medium text-black/50 hover:text-black hover:underline"
                    >
                      Post work (Stylists)
                    </button>
                  </div>

                  {(activeBraider.portfolio?.length ?? 0) > 0 && (
                    <div className="mt-7 border-t border-black/[0.06] pt-5">
                      <p className="text-xs font-semibold text-black/65">
                        Recent work by {activeBraider.name.split(' ')[0]}
                      </p>
                      <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                        {activeBraider.portfolio?.map((photo) => (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() =>
                              setLightboxPhoto({
                                url: photo.url,
                                title: `${photo.serviceTag} · ${activeBraider.name}`,
                                caption: photo.caption,
                                braiderId: activeBraider.id,
                              })
                            }
                            className="group overflow-hidden rounded-xl bg-[#f5f5f7]"
                          >
                            <img
                              src={photo.url}
                              alt={photo.caption}
                              className="h-20 w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:h-24"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      <section id="calendar" className="border-t border-black/[0.06] bg-white px-5 py-16 sm:py-24 md:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end md:gap-6">
            <div>
              <p className="text-sm font-semibold text-[#9a533e]">Live calendar</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl md:text-5xl">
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

          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4">
            {(activeBraider?.slots ?? []).map((slot) => {
              const isBookedNow = salonState.bookedSlotIds.includes(slot.id)
              const isAvailable = slot.available && !isBookedNow
              const isSelected = selectedSlotId === slot.id

              if (!isAvailable) {
                return (
                  <div
                    key={slot.id}
                    aria-disabled="true"
                    className="rounded-2xl border border-black/[0.06] bg-[#f5f5f7] px-4 py-4 text-black/40 sm:px-6 sm:py-5"
                  >
                    <p className="text-xs font-medium">{slot.dateLabel}</p>
                    <p className="mt-1 text-base font-semibold sm:text-lg">{slot.timeLabel}</p>
                    <p className="mt-2.5 inline-flex items-center gap-2 text-xs font-medium sm:mt-3">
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
                  className={`rounded-2xl border px-4 py-4 text-left transition-all sm:px-6 sm:py-5 ${
                    isSelected
                      ? 'border-black bg-[#e7f7ec] shadow-sm'
                      : 'border-[#bfe8cb] bg-[#f2faf4] hover:-translate-y-0.5 hover:border-[#6cc088]'
                  }`}
                >
                  <p className="text-xs font-medium text-black/75">{slot.dateLabel}</p>
                  <p className="mt-1 text-base font-semibold text-black sm:text-lg">{slot.timeLabel}</p>
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#1b6f3d] sm:mt-3 sm:gap-2 sm:text-xs">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#22a055]" aria-hidden="true" />
                    <span>Free · Tap to book</span>
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {(salonState.holidayTheme.enabled || activeDiscounts.length > 0 || activeUpdates.length > 0) && (
        <section id="updates" className="bg-[#f5f5f7] px-5 py-16 sm:py-24 md:py-28">
          <div className="mx-auto max-w-6xl space-y-8 sm:space-y-10">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-semibold text-[#9a533e]">Studio updates & offers</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:mt-3 sm:text-4xl md:text-5xl">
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

      <section id="studio" className="bg-black px-5 py-16 text-center text-white sm:py-28 md:py-36">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-semibold text-[#d39b7d]">
            The {salonState.studioInfo.salonName} standard
          </p>
          <h2 className="mt-4 text-[clamp(2.4rem,8vw,6.5rem)] font-semibold leading-[0.96] tracking-[-0.045em] sm:mt-5">
            Expertise you can feel.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-white/55 sm:mt-7 sm:text-lg">
            Calm appointments. Clear guidance. Exceptional technique. A salon experience
            created to make care feel effortless.
          </p>
          <div className="mt-10 grid gap-px overflow-hidden rounded-[1.75rem] bg-white/15 text-left sm:mt-16 sm:rounded-[2rem] md:grid-cols-3">
            {STUDIO_PILLARS.map(([number, title, text]) => (
              <article key={number} className="bg-[#111] p-6 sm:p-8 md:p-10">
                <p className="text-xs font-semibold text-white/35">{number}</p>
                <h3 className="mt-6 text-xl font-semibold sm:mt-10 sm:text-2xl">{title}</h3>
                <p className="mt-2.5 text-sm leading-6 text-white/50 sm:mt-3">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="px-5 py-16 text-center sm:py-28 md:py-36">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-semibold text-[#9a533e]">Your next look starts here</p>
          <h2 className="mt-4 text-4xl font-semibold leading-[0.98] tracking-[-0.04em] sm:mt-5 sm:text-5xl md:text-7xl">
            Ready when you are.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-black/50 sm:mt-6 sm:text-lg">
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
            <a href="#shop" className="hover:text-black">
              Shop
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
            <button
              type="button"
              onClick={() => setPortalOpen(true)}
              className="hover:text-black"
            >
              Stylist Portal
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

      <BraiderPortalModal
        open={portalOpen}
        braiders={salonState.braiders}
        services={salonState.services}
        initialBraiderId={activeBraider?.id ?? salonState.braiders[0]?.id ?? ''}
        onStateUpdated={(next) => setSalonState(next)}
        onClose={() => setPortalOpen(false)}
      />

      <ShopBagModal
        open={bagOpen}
        salonName={salonState.studioInfo.salonName}
        studioEmail={salonState.studioInfo.email}
        bag={bag}
        discounts={salonState.discounts}
        onUpdateQty={(productId, delta) => {
          setBag((prev) =>
            prev
              .map((line) =>
                line.product.id === productId ? { ...line, quantity: line.quantity + delta } : line,
              )
              .filter((line) => line.quantity > 0),
          )
        }}
        onRemoveItem={(productId) => {
          setBag((prev) => prev.filter((line) => line.product.id !== productId))
        }}
        onOrderPlaced={() => setBag([])}
        onClose={() => setBagOpen(false)}
      />

      {bag.length > 0 && !bagOpen && (
        <button
          type="button"
          onClick={() => setBagOpen(true)}
          className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-black px-4 py-3 text-xs font-medium text-white shadow-xl transition-transform hover:scale-[1.03] md:hidden"
        >
          <span>Bag ({bag.reduce((sum, item) => sum + item.quantity, 0)})</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px]">
            ${bag.reduce((sum, item) => sum + item.product.price * item.quantity, 0)}
          </span>
        </button>
      )}

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg overflow-hidden rounded-[2rem] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.title}
              className="max-h-[60dvh] w-full object-cover"
            />
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold">{lightboxPhoto.title}</h3>
                  <p className="mt-1 text-xs text-black/60">{lightboxPhoto.caption}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  aria-label="Close image preview"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-xs"
                >
                  ✕
                </button>
              </div>
              <div className="mt-5 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const bId = lightboxPhoto.braiderId
                    setLightboxPhoto(null)
                    openBooking(bId ? { braiderId: bId } : undefined)
                  }}
                  className="rounded-full bg-black px-5 py-2.5 text-xs font-medium text-white"
                >
                  Book a similar look
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
