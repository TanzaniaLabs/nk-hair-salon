import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  BACKDROP_PRESETS,
  DEFAULT_SALON_STATE,
  HOLIDAY_PRESETS,
  SHOP_CATEGORIES,
  type BookingRecord,
  type BookingStatus,
  type BraiderPhoto,
  type BraiderProfile,
  type DiscountOffer,
  type GalleryPhoto,
  type HolidayPresetId,
  type OrderStatus,
  type SalonState,
  type SalonUpdate,
  type ServiceItem,
  type ShopCategory,
  type ShopOrder,
  type ShopProduct,
  type StockStatus,
} from '@/data/salon'
import {
  adminLogin,
  adminLogout,
  changeAdminPassword,
  changeBraiderPin,
  deleteMediaFile,
  fetchAdminDashboard,
  readVideoDuration,
  saveAdminState,
  updateAdminBooking,
  updateAdminOrder,
  uploadMediaFile,
} from '@/lib/storage'

type AdminTab = 'bookings' | 'shop' | 'media' | 'services' | 'braiders' | 'promos' | 'holidays' | 'studio'

type AdminDashboardProps = {
  onStateUpdated: (state: SalonState) => void
  onExitAdmin: () => void
}

const DEFAULT_NEW_SLOTS = (prefix: string) => [
  { id: `${prefix}-1`, dateLabel: 'Tue, Dec 15', timeLabel: '2:00 PM', isoStart: '2026-12-15T14:00:00', available: true },
  { id: `${prefix}-2`, dateLabel: 'Wed, Dec 16', timeLabel: '11:00 AM', isoStart: '2026-12-16T11:00:00', available: true },
  { id: `${prefix}-3`, dateLabel: 'Thu, Dec 17', timeLabel: '4:00 PM', isoStart: '2026-12-17T16:00:00', available: true },
  { id: `${prefix}-4`, dateLabel: 'Fri, Dec 18', timeLabel: '1:00 PM', isoStart: '2026-12-18T13:00:00', available: true },
  { id: `${prefix}-5`, dateLabel: 'Sat, Dec 19', timeLabel: '11:00 AM', isoStart: '2026-12-19T11:00:00', available: true },
  { id: `${prefix}-6`, dateLabel: 'Sat, Dec 19', timeLabel: '4:00 PM', isoStart: '2026-12-19T16:00:00', available: true },
]

export function AdminDashboard({ onStateUpdated, onExitAdmin }: AdminDashboardProps) {
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [passcode, setPasscode] = useState('')
  const [loginError, setLoginError] = useState<string | null>(null)
  const [loggingIn, setLoggingIn] = useState(false)

  const [activeTab, setActiveTab] = useState<AdminTab>('bookings')
  const [state, setState] = useState<SalonState>(DEFAULT_SALON_STATE)
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [orders, setOrders] = useState<ShopOrder[]>([])
  const [bookingFilter, setBookingFilter] = useState<'all' | BookingStatus>('all')
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // New Shop Product form
  const [newProdName, setNewProdName] = useState('')
  const [newProdCat, setNewProdCat] = useState<ShopCategory>('Hair Extensions')
  const [newProdPrice, setNewProdPrice] = useState('120')
  const [newProdStock, setNewProdStock] = useState<StockStatus>('in-stock')
  const [newProdTag, setNewProdTag] = useState('')
  const [newProdDesc, setNewProdDesc] = useState('')
  const [newProdFile, setNewProdFile] = useState<File | null>(null)
  const [prodUploading, setProdUploading] = useState(false)

  // New Service form
  const [newSvcName, setNewSvcName] = useState('')
  const [newSvcPrice, setNewSvcPrice] = useState('180')
  const [newSvcDuration, setNewSvcDuration] = useState('180')
  const [newSvcTone, setNewSvcTone] = useState<ServiceItem['tone']>('warm')
  const [newSvcDesc, setNewSvcDesc] = useState('')

  // New Braider form
  const [newBrName, setNewBrName] = useState('')
  const [newBrRole, setNewBrRole] = useState('Braiding Specialist')
  const [newBrBio, setNewBrBio] = useState('')
  const [newBrSpecs, setNewBrSpecs] = useState('Knotless Braids, Boho Braids')
  const [newBrPhone, setNewBrPhone] = useState('(404) 555-0177')
  const [newBrEmail, setNewBrEmail] = useState('')
  const [newBrSocial, setNewBrSocial] = useState('')
  const [newBrPhoto, setNewBrPhoto] = useState('')
  const [newBrPhotoMediaId, setNewBrPhotoMediaId] = useState<string | undefined>(undefined)
  const [newBrBackdrop, setNewBrBackdrop] = useState<string>(BACKDROP_PRESETS[0].className)

  // Hero video & Website gallery upload states
  const [videoUploading, setVideoUploading] = useState(false)
  const [videoDurationNote, setVideoDurationNote] = useState<string | null>(null)
  const [galleryTitle, setGalleryTitle] = useState('')
  const [galleryCategory, setGalleryCategory] = useState('Braids')
  const [galleryCaption, setGalleryCaption] = useState('')
  const [galleryFile, setGalleryFile] = useState<File | null>(null)
  const [galleryUploading, setGalleryUploading] = useState(false)

  // Braider portfolio upload states
  const [braiderPhotoCaption, setBraiderPhotoCaption] = useState<Record<string, string>>({})
  const [braiderPhotoUploading, setBraiderPhotoUploading] = useState<string | null>(null)

  // New slot per braider input
  const [slotDateByBraider, setSlotDateByBraider] = useState<Record<string, string>>({})
  const [slotTimeByBraider, setSlotTimeByBraider] = useState<Record<string, string>>({})

  // Stylist PIN
  const [newBraiderPin, setNewBraiderPin] = useState('')
  const [pinMsg, setPinMsg] = useState<string | null>(null)

  // New Update form
  const [newUpdTitle, setNewUpdTitle] = useState('')
  const [newUpdTag, setNewUpdTag] = useState('Studio News')
  const [newUpdDate, setNewUpdDate] = useState('Dec 2026')
  const [newUpdMsg, setNewUpdMsg] = useState('')

  // New Discount form
  const [newDiscTitle, setNewDiscTitle] = useState('')
  const [newDiscCode, setNewDiscCode] = useState('')
  const [newDiscType, setNewDiscType] = useState<'percent' | 'fixed'>('percent')
  const [newDiscAmount, setNewDiscAmount] = useState('15')
  const [newDiscBanner, setNewDiscBanner] = useState('')
  const [newDiscDesc, setNewDiscDesc] = useState('')

  // Change password form
  const [curPass, setCurPass] = useState('')
  const [nextPass, setNextPass] = useState('')
  const [passMsg, setPassMsg] = useState<string | null>(null)

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current))
    }, 3000)
  }

  useEffect(() => {
    let active = true
    fetchAdminDashboard()
      .then((res) => {
        if (!active) return
        setAuthenticated(res.authenticated)
        setState(res.state)
        setBookings(res.bookings)
        setOrders(res.orders)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const persistState = async (nextState: SalonState, label = 'Changes saved') => {
    setSaving(true)
    setState(nextState)
    try {
      const saved = await saveAdminState(nextState)
      setState(saved)
      onStateUpdated(saved)
      notify(label)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoggingIn(true)
    setLoginError(null)
    try {
      await adminLogin(passcode)
      const dash = await fetchAdminDashboard()
      setAuthenticated(dash.authenticated)
      setState(dash.state)
      setBookings(dash.bookings)
      setOrders(dash.orders)
      setPasscode('')
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Invalid admin passcode')
    } finally {
      setLoggingIn(false)
    }
  }

  const handleLogout = async () => {
    await adminLogout()
    setAuthenticated(false)
  }

  const handleBookingAction = async (
    bookingId: string,
    action: { status?: BookingStatus; delete?: boolean },
  ) => {
    const res = await updateAdminBooking(bookingId, action)
    setBookings(res.bookings)
    const nextState = { ...state, bookedSlotIds: res.bookedSlotIds }
    setState(nextState)
    onStateUpdated(nextState)
    notify(action.delete ? 'Booking removed' : `Booking marked ${action.status}`)
  }

  const handleAddService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!newSvcName.trim()) return
    const nextNum = String(state.services.length + 1).padStart(2, '0')
    const id = `${newSvcName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-3)}`
    const item: ServiceItem = {
      id,
      number: nextNum,
      name: newSvcName.trim(),
      description:
        newSvcDesc.trim() ||
        'Tailored protective care designed for comfort, longevity, and a clean finish.',
      durationMin: Math.max(15, Number(newSvcDuration) || 120),
      priceFrom: Math.max(0, Number(newSvcPrice) || 100),
      tone: newSvcTone,
      active: true,
    }
    await persistState({ ...state, services: [...state.services, item] }, 'Service added')
    setNewSvcName('')
    setNewSvcDesc('')
  }

  const handleAddBraider = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!newBrName.trim()) return
    const slug = newBrName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const id = `${slug || 'stylist'}-${Date.now().toString(36).slice(-3)}`
    const first = newBrName.trim().split(/\s+/)[0].toLowerCase()
    const profile: BraiderProfile = {
      id,
      name: newBrName.trim(),
      role: newBrRole.trim() || 'Braiding Specialist',
      shortBio:
        newBrBio.trim() ||
        `${newBrName.trim()} brings calm precision and protective technique to every appointment.`,
      fullBio:
        newBrBio.trim() ||
        `${newBrName.trim()} brings calm precision, scalp-first care, and tailored protective technique to every chair visit.`,
      specialties: newBrSpecs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      phone: newBrPhone.trim() || state.studioInfo.phone,
      email: newBrEmail.trim() || `${first}@nkhairsalon.com`,
      social: newBrSocial.trim() || `@${first}nksalon`,
      studio: state.studioInfo.cityLabel,
      backdropClass: newBrBackdrop,
      photoUrl: newBrPhoto.trim() || undefined,
      photoMediaId: newBrPhotoMediaId,
      portfolio: [],
      active: true,
      slots: DEFAULT_NEW_SLOTS(id),
    }
    await persistState({ ...state, braiders: [...state.braiders, profile] }, `${profile.name} added to team`)
    setNewBrName('')
    setNewBrBio('')
    setNewBrEmail('')
    setNewBrSocial('')
    setNewBrPhoto('')
    setNewBrPhotoMediaId(undefined)
  }

  const handleHeroVideoFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setVideoUploading(true)
    setVideoDurationNote(null)
    try {
      const duration = await readVideoDuration(file)
      if (duration > 48) {
        setVideoDurationNote(`Video is ${duration}s (recommended 30–45s for fastest load).`)
      } else if (duration > 0) {
        setVideoDurationNote(`Video duration: ${duration}s`)
      }
      const uploaded = await uploadMediaFile(file)
      await deleteMediaFile(state.heroVideo.mediaId)
      const nextState: SalonState = {
        ...state,
        heroVideo: {
          ...state.heroVideo,
          enabled: true,
          url: uploaded.url,
          mediaId: uploaded.id,
          durationSec: duration || undefined,
          overlayStyle: state.heroVideo.overlayStyle === 'card' ? 'minimal' : state.heroVideo.overlayStyle,
        },
      }
      await persistState(nextState, 'Homepage background video uploaded!')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Video upload failed')
    } finally {
      setVideoUploading(false)
      event.target.value = ''
    }
  }

  const handleHeroPosterFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setVideoUploading(true)
    try {
      const uploaded = await uploadMediaFile(file)
      await deleteMediaFile(state.heroVideo.posterMediaId)
      await persistState(
        {
          ...state,
          heroVideo: {
            ...state.heroVideo,
            posterUrl: uploaded.url,
            posterMediaId: uploaded.id,
          },
        },
        'Video poster uploaded',
      )
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Poster upload failed')
    } finally {
      setVideoUploading(false)
      event.target.value = ''
    }
  }

  const handleAddGalleryPhoto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!galleryFile) return
    setGalleryUploading(true)
    try {
      const uploaded = await uploadMediaFile(galleryFile)
      const item: GalleryPhoto = {
        id: `gal_${Date.now().toString(36)}`,
        url: uploaded.url,
        mediaId: uploaded.id,
        title: galleryTitle.trim() || `${galleryCategory} Showcase`,
        category: galleryCategory,
        caption: galleryCaption.trim() || 'Crafted at NK HAIR SALON.',
        createdAt: new Date().toISOString(),
      }
      await persistState(
        { ...state, gallery: [item, ...(state.gallery ?? [])] },
        'Picture published to website gallery!',
      )
      setGalleryTitle('')
      setGalleryCaption('')
      setGalleryFile(null)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed')
    } finally {
      setGalleryUploading(false)
    }
  }

  const handleBraiderPortraitUpload = async (
    braiderId: string,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    if (!file) return
    setBraiderPhotoUploading(braiderId)
    try {
      const uploaded = await uploadMediaFile(file)
      const existing = state.braiders.find((b) => b.id === braiderId)
      await deleteMediaFile(existing?.photoMediaId)
      const braiders = state.braiders.map((b) =>
        b.id === braiderId
          ? { ...b, photoUrl: uploaded.url, photoMediaId: uploaded.id }
          : b,
      )
      await persistState({ ...state, braiders }, 'Stylist portrait updated')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Portrait upload failed')
    } finally {
      setBraiderPhotoUploading(null)
      event.target.value = ''
    }
  }

  const handleBraiderPortfolioUpload = async (
    braiderId: string,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    if (!file) return
    setBraiderPhotoUploading(braiderId)
    try {
      const uploaded = await uploadMediaFile(file)
      const target = state.braiders.find((b) => b.id === braiderId)
      const photo: BraiderPhoto = {
        id: `bp_${Date.now().toString(36)}`,
        url: uploaded.url,
        mediaId: uploaded.id,
        caption:
          (braiderPhotoCaption[braiderId] || '').trim() ||
          `Look by ${target?.name || 'NK Stylist'}`,
        serviceTag: target?.specialties?.[0] || 'Signature Style',
        createdAt: new Date().toISOString(),
      }
      const braiders = state.braiders.map((b) =>
        b.id === braiderId
          ? { ...b, portfolio: [photo, ...(b.portfolio ?? [])] }
          : b,
      )
      await persistState({ ...state, braiders }, 'Portfolio picture added!')
      setBraiderPhotoCaption((prev) => ({ ...prev, [braiderId]: '' }))
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Portfolio upload failed')
    } finally {
      setBraiderPhotoUploading(null)
      event.target.value = ''
    }
  }

  const handleAddSlot = async (braiderId: string) => {
    const dateLabel = (slotDateByBraider[braiderId] || 'Sat, Dec 26').trim()
    const timeLabel = (slotTimeByBraider[braiderId] || '2:00 PM').trim()
    const newSlot = {
      id: `${braiderId}-${Date.now().toString(36)}`,
      dateLabel,
      timeLabel,
      isoStart: new Date(Date.now() + 86400000).toISOString(),
      available: true,
    }
    const nextBraiders = state.braiders.map((b) =>
      b.id === braiderId ? { ...b, slots: [...b.slots, newSlot] } : b,
    )
    await persistState({ ...state, braiders: nextBraiders }, 'Time slot added')
  }

  const handleAddUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!newUpdTitle.trim() || !newUpdMsg.trim()) return
    const item: SalonUpdate = {
      id: `upd-${Date.now().toString(36)}`,
      title: newUpdTitle.trim(),
      tag: newUpdTag.trim() || 'Studio News',
      dateLabel: newUpdDate.trim() || 'Today',
      message: newUpdMsg.trim(),
      pinned: true,
      active: true,
    }
    await persistState({ ...state, updates: [item, ...state.updates] }, 'Update published')
    setNewUpdTitle('')
    setNewUpdMsg('')
  }

  const handleAddDiscount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!newDiscTitle.trim() || !newDiscCode.trim()) return
    const amount = Math.max(1, Number(newDiscAmount) || 10)
    const code = newDiscCode.trim().toUpperCase().replace(/\s+/g, '')
    const offer: DiscountOffer = {
      id: `disc-${Date.now().toString(36)}`,
      title: newDiscTitle.trim(),
      code,
      type: newDiscType,
      amount,
      description:
        newDiscDesc.trim() ||
        `Save ${newDiscType === 'percent' ? `${amount}%` : `$${amount}`} with code ${code}.`,
      bannerText:
        newDiscBanner.trim() ||
        `${newDiscTitle.trim()} — ${newDiscType === 'percent' ? `${amount}% off` : `$${amount} off`} with code ${code}`,
      active: true,
      showBanner: true,
    }
    await persistState({ ...state, discounts: [offer, ...state.discounts] }, 'Discount added')
    setNewDiscTitle('')
    setNewDiscCode('')
    setNewDiscBanner('')
    setNewDiscDesc('')
  }

  const handleSelectHolidayPreset = (presetId: HolidayPresetId) => {
    const preset = HOLIDAY_PRESETS[presetId]
    setState({
      ...state,
      holidayTheme: {
        ...preset,
        enabled: presetId !== 'none',
      },
    })
  }

  const handlePasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPassMsg(null)
    try {
      await changeAdminPassword(curPass, nextPass)
      setCurPass('')
      setNextPass('')
      setPassMsg('Admin passcode updated successfully.')
    } catch (err) {
      setPassMsg(err instanceof Error ? err.message : 'Unable to update passcode')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f7] text-sm text-black/60">
        Loading NK HAIR SALON Admin...
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f7] px-5 py-12">
        <div className="w-full max-w-md rounded-[2rem] border border-black/[0.06] bg-white p-8 shadow-xl md:p-10">
          <div className="text-center">
            <img
              src="/nk-mark.png"
              alt="NK HAIR SALON"
              className="mx-auto h-16 w-auto object-contain"
            />
            <p className="mt-4 font-serif text-3xl font-semibold tracking-[-0.04em]">
              {state.studioInfo.salonName}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#9a533e]">
              Studio Admin Login
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-8 space-y-4">
            {loginError && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {loginError}
              </div>
            )}

            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-medium text-black/70">
                Admin passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                autoFocus
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                placeholder="Enter studio passcode"
                className="mt-1.5 w-full rounded-xl border border-black/15 px-4 py-3 text-base outline-none focus:border-black sm:text-sm"
              />
              <p className="mt-2 text-[11px] text-black/45">
                Default initial passcode: <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-black">NKSalon2026!</code> (you can change it inside Settings).
              </p>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-black py-3 text-xs font-medium text-white transition-transform hover:scale-[1.01] disabled:opacity-50"
            >
              {loggingIn ? 'Signing in...' : 'Sign in to Studio Admin'}
            </button>
          </form>

          <button
            type="button"
            onClick={onExitAdmin}
            className="mt-6 block w-full text-center text-xs font-medium text-black/55 hover:text-black"
          >
            ← Back to {state.studioInfo.salonName} website
          </button>
        </div>
      </div>
    )
  }

  const filteredBookings =
    bookingFilter === 'all'
      ? bookings
      : bookings.filter((b) => b.status === bookingFilter)

  const pendingCount = bookings.filter((b) => b.status === 'pending').length
  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length
  const completedCount = bookings.filter((b) => b.status === 'completed').length
  const estRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.finalPrice || b.originalPrice || 0), 0)

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'bookings', label: `Bookings (${bookings.length})` },
    { id: 'shop', label: `Shop & Orders (${orders.length})` },
    { id: 'media', label: 'Hero Video & Gallery' },
    { id: 'services', label: 'Prices & Services' },
    { id: 'braiders', label: 'Team & Braiders' },
    { id: 'promos', label: 'Updates & Discounts' },
    { id: 'holidays', label: 'Holiday Themes' },
    { id: 'studio', label: 'Social & Settings' },
  ]

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f5f5f7] text-[#1d1d1f]">
      <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="whitespace-nowrap font-serif text-lg font-semibold tracking-[-0.04em] sm:text-xl">
              {state.studioInfo.salonName}
            </span>
            <span className="rounded-full bg-[#ead9c4] px-2.5 py-0.5 text-[11px] font-semibold text-[#7f4434] sm:px-3">
              Studio Admin
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {toast && (
              <span className="rounded-full bg-[#e7f7ec] px-3 py-1 text-xs font-medium text-[#1b6f3d]">
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={onExitAdmin}
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-medium text-black hover:border-black sm:px-4"
            >
              View Live Site ↗
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-black px-3.5 py-2 text-xs font-medium text-white sm:px-4"
            >
              Sign out
            </button>
          </div>
        </div>

        <div className="no-scrollbar mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3 sm:px-5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[36px] whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-black text-white'
                  : 'bg-[#f5f5f7] text-black/70 hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-5 sm:py-8">
        {activeTab === 'bookings' && (
          <section className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {[
                ['Total Bookings', String(bookings.length)],
                ['Pending Review', String(pendingCount)],
                ['Confirmed', String(confirmedCount + completedCount)],
                ['Projected Revenue', `$${estRevenue}`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white p-5 shadow-xs">
                  <p className="text-xs text-black/50">{label}</p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold tracking-tight">Manage Bookings</h2>
              <div className="flex flex-wrap gap-2">
                {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map(
                  (filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setBookingFilter(filter)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize ${
                        bookingFilter === filter
                          ? 'bg-black text-white'
                          : 'bg-white text-black/65 hover:text-black'
                      }`}
                    >
                      {filter}
                    </button>
                  ),
                )}
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 text-center">
                <p className="text-sm font-medium text-black/70">
                  No bookings in this view yet.
                </p>
                <p className="mt-1 text-xs text-black/45">
                  When clients reserve a chair on the public website, their appointment details
                  appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBookings.map((booking) => (
                  <article
                    key={booking.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl bg-white p-6 shadow-xs md:flex-row md:items-center"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-base font-semibold">{booking.clientName}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            booking.status === 'confirmed'
                              ? 'bg-[#e7f7ec] text-[#1b6f3d]'
                              : booking.status === 'completed'
                                ? 'bg-black text-white'
                                : booking.status === 'cancelled'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-[#ead9c4] text-[#7f4434]'
                          }`}
                        >
                          {booking.status}
                        </span>
                        {booking.promoCode && (
                          <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11px] font-medium text-[#9a533e]">
                            Code: {booking.promoCode}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-black/70">
                        <strong>{booking.serviceName}</strong> (${booking.finalPrice}) with{' '}
                        <strong>{booking.braiderName}</strong> · {booking.dateLabel} at{' '}
                        {booking.timeLabel}
                      </p>
                      <p className="text-xs text-black/50">
                        {booking.clientEmail}
                        {booking.clientPhone ? ` · ${booking.clientPhone}` : ''}
                        {booking.notes ? ` · Notes: "${booking.notes}"` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {booking.status !== 'confirmed' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleBookingAction(booking.id, { status: 'confirmed' })
                          }
                          className="rounded-full bg-[#1b6f3d] px-3.5 py-1.5 text-xs font-medium text-white"
                        >
                          Confirm
                        </button>
                      )}
                      {booking.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleBookingAction(booking.id, { status: 'completed' })
                          }
                          className="rounded-full bg-black px-3.5 py-1.5 text-xs font-medium text-white"
                        >
                          Complete
                        </button>
                      )}
                      {booking.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleBookingAction(booking.id, { status: 'cancelled' })
                          }
                          className="rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-medium text-black/70 hover:border-black"
                        >
                          Cancel & Free Slot
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleBookingAction(booking.id, { delete: true })}
                        className="rounded-full px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'shop' && (
          <section className="space-y-8">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {[
                ['Shop Orders', String(orders.length)],
                ['Pending Orders', String(orders.filter((o) => o.status === 'pending').length)],
                ['Active Products', String((state.products ?? []).filter((p) => p.active).length)],
                [
                  'Boutique Revenue',
                  `$${orders
                    .filter((o) => o.status !== 'cancelled')
                    .reduce((sum, o) => sum + (o.total || 0), 0)}`,
                ],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white p-5 shadow-xs">
                  <p className="text-xs text-black/50">{label}</p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-semibold tracking-tight">Shop Orders Log</h2>
                <div className="flex flex-wrap gap-2">
                  {(['all', 'pending', 'confirmed', 'ready', 'completed', 'cancelled'] as const).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setOrderFilter(f)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize ${
                          orderFilter === f
                            ? 'bg-black text-white'
                            : 'bg-white text-black/65 hover:text-black'
                        }`}
                      >
                        {f}
                      </button>
                    ),
                  )}
                </div>
              </div>

              {(orderFilter === 'all'
                ? orders
                : orders.filter((o) => o.status === orderFilter)
              ).length === 0 ? (
                <div className="rounded-3xl bg-white p-8 text-center">
                  <p className="text-sm font-medium text-black/70">No boutique orders in this view yet.</p>
                  <p className="mt-1 text-xs text-black/45">
                    Orders placed for hair extensions, wigs, handbags, or accessories appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {(orderFilter === 'all'
                    ? orders
                    : orders.filter((o) => o.status === orderFilter)
                  ).map((order) => (
                    <article
                      key={order.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl bg-white p-6 shadow-xs md:flex-row md:items-center"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-base font-semibold">{order.clientName}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              order.status === 'ready' || order.status === 'confirmed'
                                ? 'bg-[#e7f7ec] text-[#1b6f3d]'
                                : order.status === 'completed'
                                  ? 'bg-black text-white'
                                  : order.status === 'cancelled'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-[#ead9c4] text-[#7f4434]'
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11px] font-medium text-black/70">
                            {order.fulfillment === 'pickup' ? 'In-Store Pickup' : 'Delivery'}
                          </span>
                        </div>
                        <p className="text-xs text-black/75">
                          <strong>Total: ${order.total}</strong> ·{' '}
                          {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                        </p>
                        <p className="text-xs text-black/50">
                          {order.clientEmail}
                          {order.clientPhone ? ` · ${order.clientPhone}` : ''}
                          {order.fulfillment === 'delivery' ? ` · ${order.deliveryAddress}` : ''}
                          {order.notes ? ` · Notes: "${order.notes}"` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {order.status === 'pending' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const next = await updateAdminOrder(order.id, { status: 'confirmed' })
                              setOrders(next)
                              notify('Order confirmed')
                            }}
                            className="rounded-full bg-[#1b6f3d] px-3.5 py-1.5 text-xs font-medium text-white"
                          >
                            Confirm
                          </button>
                        )}
                        {order.status !== 'ready' && order.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const next = await updateAdminOrder(order.id, { status: 'ready' })
                              setOrders(next)
                              notify('Marked ready')
                            }}
                            className="rounded-full bg-[#ead9c4] px-3.5 py-1.5 text-xs font-medium text-[#7f4434]"
                          >
                            Mark Ready
                          </button>
                        )}
                        {order.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const next = await updateAdminOrder(order.id, { status: 'completed' })
                              setOrders(next)
                              notify('Order completed')
                            }}
                            className="rounded-full bg-black px-3.5 py-1.5 text-xs font-medium text-white"
                          >
                            Complete
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const next = await updateAdminOrder(order.id, { delete: true })
                            setOrders(next)
                            notify('Order removed')
                          }}
                          className="rounded-full px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6 border-t border-black/[0.08] pt-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">
                    Women&apos;s Boutique Inventory
                  </h2>
                  <p className="text-xs text-black/55">
                    Add or edit hair extensions, wigs, women&apos;s handbags, accessories, and care
                    products.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistState(state, 'Boutique catalog saved')}
                  className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white"
                >
                  {saving ? 'Saving...' : 'Save Catalog Changes'}
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (!newProdName.trim()) return
                  setProdUploading(true)
                  try {
                    let imageUrl: string | undefined
                    let imageMediaId: string | undefined
                    if (newProdFile) {
                      const uploaded = await uploadMediaFile(newProdFile)
                      imageUrl = uploaded.url
                      imageMediaId = uploaded.id
                    }
                    const item: ShopProduct = {
                      id: `prod_${Date.now().toString(36)}`,
                      name: newProdName.trim(),
                      category: newProdCat,
                      price: Math.max(1, Number(newProdPrice) || 50),
                      description:
                        newProdDesc.trim() ||
                        `Curated ${newProdCat.toLowerCase()} piece from NK HAIR SALON Boutique.`,
                      tag: newProdTag.trim() || undefined,
                      imageUrl,
                      imageMediaId,
                      stockStatus: newProdStock,
                      active: true,
                    }
                    await persistState(
                      { ...state, products: [item, ...(state.products ?? [])] },
                      `${item.name} added to shop`,
                    )
                    setNewProdName('')
                    setNewProdTag('')
                    setNewProdDesc('')
                    setNewProdFile(null)
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Unable to add product')
                  } finally {
                    setProdUploading(false)
                  }
                }}
                className="space-y-4 rounded-3xl bg-white p-6 shadow-xs"
              >
                <h3 className="text-base font-semibold">Add New Boutique Product</h3>
                <div className="grid gap-3 sm:grid-cols-4">
                  <input
                    type="text"
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="Product name (e.g. Raw Deep Wave 24in)"
                    className="rounded-xl border border-black/15 px-3.5 py-2 text-base sm:col-span-2 sm:text-sm"
                  />
                  <select
                    value={newProdCat}
                    onChange={(e) => setNewProdCat(e.target.value as ShopCategory)}
                    className="rounded-xl border border-black/15 bg-white px-3 py-2 text-base sm:text-sm"
                  >
                    {SHOP_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    placeholder="Price ($)"
                    className="rounded-xl border border-black/15 px-3.5 py-2 text-base sm:text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value as StockStatus)}
                    className="rounded-xl border border-black/15 bg-white px-3 py-2 text-base sm:text-sm"
                  >
                    <option value="in-stock">In Stock</option>
                    <option value="low-stock">Low Stock</option>
                    <option value="sold-out">Sold Out</option>
                  </select>
                  <input
                    type="text"
                    value={newProdTag}
                    onChange={(e) => setNewProdTag(e.target.value)}
                    placeholder="Optional badge (e.g. New Arrival)"
                    className="rounded-xl border border-black/15 px-3.5 py-2 text-base sm:text-sm"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setNewProdFile(e.target.files?.[0] || null)}
                    className="block w-full rounded-xl border border-dashed border-black/25 bg-[#f5f5f7] px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  placeholder="Product details (length, material, color, fit)..."
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-base sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={prodUploading}
                  className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  {prodUploading ? 'Uploading...' : '+ Add Product to Shop'}
                </button>
              </form>

              <div className="grid gap-4 md:grid-cols-2">
                {(state.products ?? []).map((product) => (
                  <article key={product.id} className="space-y-3 rounded-2xl bg-white p-5 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-14 w-14 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#ead9c4] text-[10px] font-semibold text-[#7f4434]">
                            {product.category.split(' ')[0]}
                          </div>
                        )}
                        <div>
                          <p className="text-[11px] font-semibold text-[#9a533e]">
                            {product.category}
                          </p>
                          <p className="text-sm font-semibold">{product.name}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-xs text-black/70">
                          <input
                            type="checkbox"
                            checked={product.active}
                            onChange={(e) => {
                              const products = state.products.map((p) =>
                                p.id === product.id ? { ...p, active: e.target.checked } : p,
                              )
                              setState({ ...state, products })
                            }}
                          />
                          Live
                        </label>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteMediaFile(product.imageMediaId)
                            const products = state.products.filter((p) => p.id !== product.id)
                            await persistState({ ...state, products }, 'Product removed')
                          }}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-black/50">Price ($)</label>
                        <input
                          type="number"
                          min={0}
                          value={product.price}
                          onChange={(e) => {
                            const products = state.products.map((p) =>
                              p.id === product.id
                                ? { ...p, price: Number(e.target.value) || 0 }
                                : p,
                            )
                            setState({ ...state, products })
                          }}
                          className="mt-1 w-full rounded-xl border border-black/15 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-black/50">Stock</label>
                        <select
                          value={product.stockStatus}
                          onChange={(e) => {
                            const products = state.products.map((p) =>
                              p.id === product.id
                                ? { ...p, stockStatus: e.target.value as StockStatus }
                                : p,
                            )
                            setState({ ...state, products })
                          }}
                          className="mt-1 w-full rounded-xl border border-black/15 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="in-stock">In Stock</option>
                          <option value="low-stock">Low Stock</option>
                          <option value="sold-out">Sold Out</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-black/50">Photo</label>
                        <label className="mt-1 block cursor-pointer rounded-xl border border-black/15 bg-[#f5f5f7] px-2.5 py-1.5 text-center text-xs font-medium">
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={async (e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              try {
                                const uploaded = await uploadMediaFile(file)
                                await deleteMediaFile(product.imageMediaId)
                                const products = state.products.map((p) =>
                                  p.id === product.id
                                    ? { ...p, imageUrl: uploaded.url, imageMediaId: uploaded.id }
                                    : p,
                                )
                                await persistState({ ...state, products }, 'Product photo updated')
                              } catch (err) {
                                notify(err instanceof Error ? err.message : 'Upload failed')
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={product.description}
                      onChange={(e) => {
                        const products = state.products.map((p) =>
                          p.id === product.id ? { ...p, description: e.target.value } : p,
                        )
                        setState({ ...state, products })
                      }}
                      className="w-full rounded-xl border border-black/15 px-3 py-1.5 text-xs text-black/75"
                    />
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'media' && (
          <section className="space-y-8">
            <div className="space-y-5 rounded-3xl bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a533e]">
                    Homepage Showcase
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                    30–45s Background Video
                  </h2>
                  <p className="mt-1 text-xs text-black/55">
                    Upload a 30–45 second MP4 or WebM clip (up to 24 MB) showing your braiding &
                    hair work in motion, or paste a hosted video URL.
                  </p>
                </div>
                <label className="flex items-center gap-2 rounded-full bg-[#f5f5f7] px-4 py-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={state.heroVideo.enabled}
                    onChange={(e) =>
                      persistState(
                        {
                          ...state,
                          heroVideo: { ...state.heroVideo, enabled: e.target.checked },
                        },
                        e.target.checked ? 'Homepage video enabled' : 'Homepage video paused',
                      )
                    }
                  />
                  Show on homepage
                </label>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-black/70">
                      Upload 30–45s video file (MP4 / WebM)
                    </label>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      disabled={videoUploading}
                      onChange={handleHeroVideoFile}
                      className="mt-1.5 block w-full rounded-2xl border border-dashed border-black/25 bg-[#f5f5f7] px-4 py-3 text-xs"
                    />
                    {videoUploading && (
                      <p className="mt-2 text-xs font-medium text-[#9a533e]">
                        Uploading video to Cloudflare storage...
                      </p>
                    )}
                    {videoDurationNote && (
                      <p className="mt-2 text-xs font-medium text-[#1b6f3d]">
                        {videoDurationNote}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-black/70">
                      Or paste direct video URL
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="url"
                        value={state.heroVideo.url}
                        onChange={(e) =>
                          setState({
                            ...state,
                            heroVideo: { ...state.heroVideo, url: e.target.value },
                          })
                        }
                        placeholder="https://.../salon-reel.mp4"
                        className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-base sm:text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          persistState(
                            {
                              ...state,
                              heroVideo: {
                                ...state.heroVideo,
                                enabled: Boolean(state.heroVideo.url.trim()),
                              },
                            },
                            'Video settings saved',
                          )
                        }
                        className="shrink-0 rounded-xl bg-black px-4 py-2 text-xs font-medium text-white"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-black/70">
                        Overlay style
                      </label>
                      <select
                        value={state.heroVideo.overlayStyle}
                        onChange={(e) =>
                          persistState(
                            {
                              ...state,
                              heroVideo: {
                                ...state.heroVideo,
                                overlayStyle: e.target.value as 'none' | 'minimal' | 'card',
                              },
                            },
                            'Video overlay updated',
                          )
                        }
                        className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-base sm:text-sm"
                      >
                        <option value="minimal">Small Corner Label (Recommended)</option>
                        <option value="none">Clean Video Only (No Logo Overlay)</option>
                        <option value="card">Centered Frosted Brand Card</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-black/70">
                        Optional poster cover image
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={videoUploading}
                        onChange={handleHeroPosterFile}
                        className="mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  {state.heroVideo.url && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteMediaFile(state.heroVideo.mediaId)
                        await deleteMediaFile(state.heroVideo.posterMediaId)
                        await persistState(
                          {
                            ...state,
                            heroVideo: {
                              enabled: false,
                              url: '',
                              overlayStyle: state.heroVideo.overlayStyle,
                              headline: state.heroVideo.headline,
                            },
                          },
                          'Homepage video removed',
                        )
                      }}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove uploaded video
                    </button>
                  )}
                </div>

                <div className="overflow-hidden rounded-2xl bg-[#17120f] text-white">
                  {state.heroVideo.url ? (
                    <video
                      src={state.heroVideo.url}
                      poster={state.heroVideo.posterUrl}
                      controls
                      muted
                      loop
                      playsInline
                      className="h-64 w-full object-cover sm:h-72"
                    />
                  ) : (
                    <div className="flex h-64 flex-col items-center justify-center p-6 text-center sm:h-72">
                      <p className="text-sm font-medium text-white/80">No background video yet</p>
                      <p className="mt-1 max-w-xs text-xs text-white/45">
                        Upload a 30–45s showcase video on the left to display live salon artistry on
                        the homepage.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-6 rounded-3xl bg-white p-6 shadow-xs sm:p-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a533e]">
                  Website Lookbook
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                  Post Pictures on Website
                </h2>
                <p className="mt-1 text-xs text-black/55">
                  Upload photos of finished styles, studio vibes, or transformations to display in
                  the public Lookbook gallery.
                </p>
              </div>

              <form onSubmit={handleAddGalleryPhoto} className="grid gap-4 rounded-2xl bg-[#f5f5f7] p-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-black/70">Choose image</label>
                  <input
                    type="file"
                    accept="image/*"
                    required
                    onChange={(e) => setGalleryFile(e.target.files?.[0] || null)}
                    className="mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/70">Category</label>
                  <select
                    value={galleryCategory}
                    onChange={(e) => setGalleryCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-base sm:text-sm"
                  >
                    <option>Braids</option>
                    <option>Boho & Fulani</option>
                    <option>Locs</option>
                    <option>Natural Styling</option>
                    <option>Studio</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/70">Title</label>
                  <input
                    type="text"
                    value={galleryTitle}
                    onChange={(e) => setGalleryTitle(e.target.value)}
                    placeholder="e.g. Waist-Length Knotless"
                    className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/70">Caption</label>
                  <input
                    type="text"
                    value={galleryCaption}
                    onChange={(e) => setGalleryCaption(e.target.value)}
                    placeholder="Optional caption or stylist credit"
                    className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-base sm:text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={galleryUploading || !galleryFile}
                    className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white disabled:opacity-50"
                  >
                    {galleryUploading ? 'Publishing...' : '+ Post Picture to Website'}
                  </button>
                </div>
              </form>

              {(state.gallery?.length ?? 0) === 0 ? (
                <p className="text-xs text-black/45">
                  No gallery pictures posted yet. Upload your first look above.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {state.gallery.map((photo) => (
                    <article
                      key={photo.id}
                      className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white"
                    >
                      <img
                        src={photo.url}
                        alt={photo.title}
                        className="h-48 w-full object-cover"
                      />
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-semibold text-[#9a533e]">
                              {photo.category}
                            </p>
                            <h3 className="text-sm font-semibold">{photo.title}</h3>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteMediaFile(photo.mediaId)
                              await persistState(
                                {
                                  ...state,
                                  gallery: state.gallery.filter((g) => g.id !== photo.id),
                                },
                                'Picture deleted',
                              )
                            }}
                            className="text-xs text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                        <p className="mt-1 text-xs text-black/55">{photo.caption}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'services' && (
          <section className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">Services & Prices</h2>
                <p className="text-xs text-black/55">
                  Adjust pricing, durations, descriptions, or add new salon services.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => persistState(state, 'Prices & services saved')}
                className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white"
              >
                {saving ? 'Saving...' : 'Save all changes'}
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {state.services.map((service, idx) => (
                <div key={service.id} className="space-y-3 rounded-2xl bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#9a533e]">{service.number}</span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-black/70">
                        <input
                          type="checkbox"
                          checked={service.active}
                          onChange={(e) => {
                            const services = state.services.map((s) =>
                              s.id === service.id ? { ...s, active: e.target.checked } : s,
                            )
                            setState({ ...state, services })
                          }}
                        />
                        Visible
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const services = state.services.filter((s) => s.id !== service.id)
                          persistState({ ...state, services }, 'Service removed')
                        }}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={service.name}
                    aria-label={`Service name ${idx + 1}`}
                    onChange={(e) => {
                      const services = state.services.map((s) =>
                        s.id === service.id ? { ...s, name: e.target.value } : s,
                      )
                      setState({ ...state, services })
                    }}
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm font-semibold"
                  />

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-black/50">From Price ($)</label>
                      <input
                        type="number"
                        min={0}
                        value={service.priceFrom}
                        onChange={(e) => {
                          const services = state.services.map((s) =>
                            s.id === service.id
                              ? { ...s, priceFrom: Number(e.target.value) || 0 }
                              : s,
                          )
                          setState({ ...state, services })
                        }}
                        className="mt-1 w-full rounded-xl border border-black/15 px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-black/50">Duration (min)</label>
                      <input
                        type="number"
                        min={15}
                        step={15}
                        value={service.durationMin}
                        onChange={(e) => {
                          const services = state.services.map((s) =>
                            s.id === service.id
                              ? { ...s, durationMin: Number(e.target.value) || 60 }
                              : s,
                          )
                          setState({ ...state, services })
                        }}
                        className="mt-1 w-full rounded-xl border border-black/15 px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-black/50">Card Tone</label>
                      <select
                        value={service.tone}
                        onChange={(e) => {
                          const services = state.services.map((s) =>
                            s.id === service.id
                              ? { ...s, tone: e.target.value as ServiceItem['tone'] }
                              : s,
                          )
                          setState({ ...state, services })
                        }}
                        className="mt-1 w-full rounded-xl border border-black/15 bg-white px-2.5 py-1.5 text-sm"
                      >
                        <option value="dark">Dark</option>
                        <option value="light">White</option>
                        <option value="warm">Warm</option>
                      </select>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={service.description}
                    onChange={(e) => {
                      const services = state.services.map((s) =>
                        s.id === service.id ? { ...s, description: e.target.value } : s,
                      )
                      setState({ ...state, services })
                    }}
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-xs text-black/75"
                  />
                </div>
              ))}
            </div>

            <form onSubmit={handleAddService} className="space-y-4 rounded-3xl bg-white p-7 shadow-xs">
              <h3 className="text-lg font-semibold">Add New Service</h3>
              <div className="grid gap-4 sm:grid-cols-4">
                <input
                  type="text"
                  required
                  value={newSvcName}
                  onChange={(e) => setNewSvcName(e.target.value)}
                  placeholder="Service name (e.g. Silk Press)"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm sm:col-span-2"
                />
                <input
                  type="number"
                  min={0}
                  required
                  value={newSvcPrice}
                  onChange={(e) => setNewSvcPrice(e.target.value)}
                  placeholder="Price ($)"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="number"
                  min={15}
                  required
                  value={newSvcDuration}
                  onChange={(e) => setNewSvcDuration(e.target.value)}
                  placeholder="Minutes"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-4">
                <input
                  type="text"
                  value={newSvcDesc}
                  onChange={(e) => setNewSvcDesc(e.target.value)}
                  placeholder="Short description..."
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm sm:col-span-3"
                />
                <select
                  value={newSvcTone}
                  onChange={(e) => setNewSvcTone(e.target.value as ServiceItem['tone'])}
                  className="rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="warm">Warm Card</option>
                  <option value="light">White Card</option>
                  <option value="dark">Dark Card</option>
                </select>
              </div>
              <button
                type="submit"
                className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white"
              >
                + Add Service
              </button>
            </form>
          </section>
        )}

        {activeTab === 'braiders' && (
          <section className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">Team & Braider Profiles</h2>
                <p className="text-xs text-black/55">
                  Add new braiders who join your team and manage each stylist&apos;s live calendar.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => persistState(state, 'Team profiles saved')}
                className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white"
              >
                {saving ? 'Saving...' : 'Save team changes'}
              </button>
            </div>

            <form onSubmit={handleAddBraider} className="space-y-4 rounded-3xl bg-white p-7 shadow-xs">
              <h3 className="text-lg font-semibold">Add New Braider to Team</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newBrName}
                  onChange={(e) => setNewBrName(e.target.value)}
                  placeholder="Full name (e.g. Iman Carter)"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newBrRole}
                  onChange={(e) => setNewBrRole(e.target.value)}
                  placeholder="Role (e.g. Master Braider)"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="text"
                  value={newBrSpecs}
                  onChange={(e) => setNewBrSpecs(e.target.value)}
                  placeholder="Specialties (comma-separated)"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-4">
                <input
                  type="text"
                  value={newBrPhone}
                  onChange={(e) => setNewBrPhone(e.target.value)}
                  placeholder="Phone"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="email"
                  value={newBrEmail}
                  onChange={(e) => setNewBrEmail(e.target.value)}
                  placeholder="Email (auto if blank)"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="text"
                  value={newBrSocial}
                  onChange={(e) => setNewBrSocial(e.target.value)}
                  placeholder="Social @handle"
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
                />
                <select
                  value={newBrBackdrop}
                  onChange={(e) => setNewBrBackdrop(e.target.value)}
                  className="rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm"
                >
                  {BACKDROP_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.className}>
                      {preset.label} Backdrop
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <textarea
                  rows={2}
                  value={newBrBio}
                  onChange={(e) => setNewBrBio(e.target.value)}
                  placeholder="Short stylist bio..."
                  className="rounded-xl border border-black/15 px-3.5 py-2.5 text-sm sm:col-span-2"
                />
                <div className="space-y-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      try {
                        const uploaded = await uploadMediaFile(file)
                        setNewBrPhoto(uploaded.url)
                        setNewBrPhotoMediaId(uploaded.id)
                        notify('Portrait uploaded')
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Upload failed')
                      }
                    }}
                    className="block w-full rounded-xl border border-dashed border-black/25 bg-[#f5f5f7] px-3 py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={newBrPhoto}
                    onChange={(e) => setNewBrPhoto(e.target.value)}
                    placeholder="Or paste portrait URL"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white"
              >
                + Add Braider Profile
              </button>
            </form>

            <div className="space-y-4">
              {state.braiders.map((braider) => (
                <article key={braider.id} className="space-y-4 rounded-3xl bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#9a533e]">{braider.role}</p>
                      <h3 className="text-xl font-semibold">{braider.name}</h3>
                      <p className="mt-1 text-xs text-black/55">
                        {braider.email} · {braider.social} · {braider.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-black/75">
                        <input
                          type="checkbox"
                          checked={braider.active}
                          onChange={(e) => {
                            const braiders = state.braiders.map((b) =>
                              b.id === braider.id ? { ...b, active: e.target.checked } : b,
                            )
                            persistState({ ...state, braiders })
                          }}
                        />
                        Active on site
                      </label>
                      {state.braiders.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const braiders = state.braiders.filter((b) => b.id !== braider.id)
                            persistState({ ...state, braiders }, `${braider.name} removed`)
                          }}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-black/60">
                      Availability Slots (click to toggle Free / Busy):
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {braider.slots.map((slot) => {
                        const isReserved = state.bookedSlotIds.includes(slot.id)
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => {
                              const braiders = state.braiders.map((b) =>
                                b.id === braider.id
                                  ? {
                                      ...b,
                                      slots: b.slots.map((s) =>
                                        s.id === slot.id ? { ...s, available: !s.available } : s,
                                      ),
                                    }
                                  : b,
                              )
                              persistState({ ...state, braiders }, 'Slot updated')
                            }}
                            className={`rounded-xl border px-3 py-1.5 text-xs ${
                              isReserved
                                ? 'border-black bg-black text-white'
                                : slot.available
                                  ? 'border-[#bfe8cb] bg-[#f2faf4] text-[#1b6f3d]'
                                  : 'border-black/10 bg-[#f5f5f7] text-black/45'
                            }`}
                          >
                            {slot.dateLabel} · {slot.timeLabel} (
                            {isReserved ? 'Booked' : slot.available ? 'Free' : 'Busy'})
                          </button>
                        )
                      })}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={slotDateByBraider[braider.id] ?? ''}
                        onChange={(e) =>
                          setSlotDateByBraider({
                            ...slotDateByBraider,
                            [braider.id]: e.target.value,
                          })
                        }
                        placeholder="Date (e.g. Sun, Dec 20)"
                        className="rounded-xl border border-black/15 px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={slotTimeByBraider[braider.id] ?? ''}
                        onChange={(e) =>
                          setSlotTimeByBraider({
                            ...slotTimeByBraider,
                            [braider.id]: e.target.value,
                          })
                        }
                        placeholder="Time (e.g. 2:00 PM)"
                        className="rounded-xl border border-black/15 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSlot(braider.id)}
                        className="rounded-full bg-[#f5f5f7] px-4 py-1.5 text-xs font-medium text-black hover:bg-black hover:text-white"
                      >
                        + Add Slot
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-black/[0.06] pt-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium text-black/65">Profile portrait</p>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={braiderPhotoUploading === braider.id}
                          onChange={(e) => handleBraiderPortraitUpload(braider.id, e)}
                          className="mt-1.5 block w-full rounded-xl border border-black/15 bg-[#f5f5f7] px-3 py-2 text-xs"
                        />
                      </div>

                      <div>
                        <p className="text-xs font-medium text-black/65">
                          Add picture to {braider.name.split(' ')[0]}&apos;s portfolio
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={braiderPhotoCaption[braider.id] ?? ''}
                            onChange={(e) =>
                              setBraiderPhotoCaption({
                                ...braiderPhotoCaption,
                                [braider.id]: e.target.value,
                              })
                            }
                            placeholder="Caption (e.g. Boho knotless)"
                            className="min-w-[140px] flex-1 rounded-xl border border-black/15 px-3 py-1.5 text-xs"
                          />
                          <label className="cursor-pointer rounded-full bg-black px-3.5 py-2 text-xs font-medium text-white">
                            {braiderPhotoUploading === braider.id ? 'Uploading...' : '+ Upload Photo'}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={braiderPhotoUploading === braider.id}
                              onChange={(e) => handleBraiderPortfolioUpload(braider.id, e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {(braider.portfolio?.length ?? 0) > 0 && (
                      <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                        {braider.portfolio?.map((photo) => (
                          <div key={photo.id} className="relative overflow-hidden rounded-xl">
                            <img
                              src={photo.url}
                              alt={photo.caption}
                              className="h-24 w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteMediaFile(photo.mediaId)
                                const braiders = state.braiders.map((b) =>
                                  b.id === braider.id
                                    ? {
                                        ...b,
                                        portfolio: (b.portfolio ?? []).filter(
                                          (p) => p.id !== photo.id,
                                        ),
                                      }
                                    : b,
                                )
                                await persistState({ ...state, braiders }, 'Portfolio photo removed')
                              }}
                              className="absolute top-1.5 right-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'promos' && (
          <section className="grid gap-8 lg:grid-cols-2">
            <div className="space-y-5">
              <h2 className="text-2xl font-semibold tracking-tight">Opening & Promo Discounts</h2>
              <form
                onSubmit={handleAddDiscount}
                className="space-y-3 rounded-3xl bg-white p-6 shadow-xs"
              >
                <h3 className="text-sm font-semibold">Create New Discount</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={newDiscTitle}
                    onChange={(e) => setNewDiscTitle(e.target.value)}
                    placeholder="Title (e.g. Opening Day Offer)"
                    className="rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newDiscCode}
                    onChange={(e) => setNewDiscCode(e.target.value)}
                    placeholder="Code (e.g. WELCOME25)"
                    className="rounded-xl border border-black/15 px-3 py-2 text-sm uppercase"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={newDiscType}
                    onChange={(e) => setNewDiscType(e.target.value as 'percent' | 'fixed')}
                    className="rounded-xl border border-black/15 bg-white px-3 py-2 text-sm"
                  >
                    <option value="percent">Percentage (% off)</option>
                    <option value="fixed">Fixed Dollar ($ off)</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newDiscAmount}
                    onChange={(e) => setNewDiscAmount(e.target.value)}
                    placeholder="Amount"
                    className="rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
                <input
                  type="text"
                  value={newDiscBanner}
                  onChange={(e) => setNewDiscBanner(e.target.value)}
                  placeholder="Top banner text (optional)"
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newDiscDesc}
                  onChange={(e) => setNewDiscDesc(e.target.value)}
                  placeholder="Offer details for clients..."
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-full bg-black px-5 py-2.5 text-xs font-medium text-white"
                >
                  + Add Discount
                </button>
              </form>

              <div className="space-y-3">
                {state.discounts.map((disc) => (
                  <div key={disc.id} className="space-y-2 rounded-2xl bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-[#ead9c4] px-2.5 py-0.5 text-[11px] font-semibold text-[#7f4434]">
                          {disc.code}
                        </span>
                        <h4 className="mt-1.5 text-sm font-semibold">
                          {disc.title} (
                          {disc.type === 'percent' ? `${disc.amount}% off` : `$${disc.amount} off`})
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const discounts = state.discounts.filter((d) => d.id !== disc.id)
                          persistState({ ...state, discounts }, 'Discount removed')
                        }}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                    <p className="text-xs text-black/60">{disc.description}</p>
                    <div className="flex flex-wrap gap-4 pt-1 text-xs">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={disc.active}
                          onChange={(e) => {
                            const discounts = state.discounts.map((d) =>
                              d.id === disc.id ? { ...d, active: e.target.checked } : d,
                            )
                            persistState({ ...state, discounts }, 'Discount status updated')
                          }}
                        />
                        Active at checkout
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={disc.showBanner}
                          onChange={(e) => {
                            const discounts = state.discounts.map((d) =>
                              d.id === disc.id ? { ...d, showBanner: e.target.checked } : d,
                            )
                            persistState({ ...state, discounts }, 'Banner updated')
                          }}
                        />
                        Show top promo banner
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              <h2 className="text-2xl font-semibold tracking-tight">Salon Updates & News</h2>
              <form
                onSubmit={handleAddUpdate}
                className="space-y-3 rounded-3xl bg-white p-6 shadow-xs"
              >
                <h3 className="text-sm font-semibold">Post New Update</h3>
                <input
                  type="text"
                  required
                  value={newUpdTitle}
                  onChange={(e) => setNewUpdTitle(e.target.value)}
                  placeholder="Headline (e.g. Holiday Hours & Walk-Ins)"
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newUpdTag}
                    onChange={(e) => setNewUpdTag(e.target.value)}
                    placeholder="Tag (e.g. Studio News)"
                    className="rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={newUpdDate}
                    onChange={(e) => setNewUpdDate(e.target.value)}
                    placeholder="Date label (e.g. Dec 2026)"
                    className="rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  value={newUpdMsg}
                  onChange={(e) => setNewUpdMsg(e.target.value)}
                  placeholder="Write your announcement for clients..."
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-full bg-black px-5 py-2.5 text-xs font-medium text-white"
                >
                  + Publish Update
                </button>
              </form>

              <div className="space-y-3">
                {state.updates.map((upd) => (
                  <div key={upd.id} className="space-y-2 rounded-2xl bg-white p-5 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold text-[#9a533e]">
                          {upd.tag} · {upd.dateLabel}
                        </span>
                        <h4 className="mt-1 text-sm font-semibold">{upd.title}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updates = state.updates.filter((u) => u.id !== upd.id)
                          persistState({ ...state, updates }, 'Update deleted')
                        }}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                    <p className="text-xs text-black/60">{upd.message}</p>
                    <label className="flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={upd.active}
                        onChange={(e) => {
                          const updates = state.updates.map((u) =>
                            u.id === upd.id ? { ...u, active: e.target.checked } : u,
                          )
                          persistState({ ...state, updates }, 'Update visibility saved')
                        }}
                      />
                      Visible on website
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'holidays' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">Holiday & Seasonal Themes</h2>
                <p className="text-xs text-black/55">
                  Select a holiday preset or craft a custom greeting banner to wish clients on
                  special occasions.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => persistState(state, 'Holiday theme published')}
                className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white"
              >
                {saving ? 'Saving...' : 'Save Holiday Theme'}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(Object.keys(HOLIDAY_PRESETS) as HolidayPresetId[]).map((presetId) => {
                const preset = HOLIDAY_PRESETS[presetId]
                const isSelected = state.holidayTheme.presetId === presetId
                return (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => handleSelectHolidayPreset(presetId)}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-black bg-white ring-2 ring-black'
                        : 'border-black/10 bg-white hover:border-black/30'
                    }`}
                  >
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${preset.accentBg} ${preset.accentText}`}
                    >
                      {preset.badge}
                    </span>
                    <p className="mt-2.5 text-xs font-semibold text-black">{preset.headline}</p>
                  </button>
                )
              })}
            </div>

            <div className="space-y-4 rounded-3xl bg-white p-7 shadow-xs">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={state.holidayTheme.enabled}
                  onChange={(e) =>
                    setState({
                      ...state,
                      holidayTheme: { ...state.holidayTheme, enabled: e.target.checked },
                    })
                  }
                />
                Show holiday greeting banner on public website
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-black/65">Holiday Badge</label>
                  <input
                    type="text"
                    value={state.holidayTheme.badge}
                    onChange={(e) =>
                      setState({
                        ...state,
                        holidayTheme: { ...state.holidayTheme, badge: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/65">
                    Greeting Headline
                  </label>
                  <input
                    type="text"
                    value={state.holidayTheme.headline}
                    onChange={(e) =>
                      setState({
                        ...state,
                        holidayTheme: { ...state.holidayTheme, headline: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-black/65">Wish Message</label>
                <textarea
                  rows={2}
                  value={state.holidayTheme.message}
                  onChange={(e) =>
                    setState({
                      ...state,
                      holidayTheme: { ...state.holidayTheme, message: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm"
                />
              </div>

              <div className={`rounded-2xl p-5 ${state.holidayTheme.bannerBg}`}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-80">
                  Live Preview · {state.holidayTheme.badge}
                </p>
                <p className="mt-1 text-lg font-semibold">{state.holidayTheme.headline}</p>
                <p className="mt-1 text-xs opacity-85">{state.holidayTheme.message}</p>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'studio' && (
          <section className="grid gap-8 lg:grid-cols-2">
            <div className="space-y-4 rounded-3xl bg-white p-7 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Social Media Handles</h2>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistState(state, 'Social & studio settings saved')}
                  className="rounded-full bg-black px-5 py-2 text-xs font-medium text-white"
                >
                  Save Settings
                </button>
              </div>
              <p className="text-xs text-black/55">
                Clients can follow your salon directly from the contact section and footer.
              </p>

              {(
                [
                  ['instagram', 'Instagram (@handle or URL)'],
                  ['tiktok', 'TikTok (@handle or URL)'],
                  ['facebook', 'Facebook (page or URL)'],
                  ['youtube', 'YouTube (@channel or URL)'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-black/70">{label}</label>
                  <input
                    type="text"
                    value={state.socials[key]}
                    onChange={(e) =>
                      setState({
                        ...state,
                        socials: { ...state.socials, [key]: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm"
                  />
                </div>
              ))}

              <h3 className="pt-4 text-base font-semibold">Studio Details & Hours</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-black/70">Hours</label>
                  <input
                    type="text"
                    value={state.studioInfo.hours}
                    onChange={(e) =>
                      setState({
                        ...state,
                        studioInfo: { ...state.studioInfo, hours: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/70">Address / City</label>
                  <input
                    type="text"
                    value={state.studioInfo.address}
                    onChange={(e) =>
                      setState({
                        ...state,
                        studioInfo: { ...state.studioInfo, address: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/70">Phone</label>
                  <input
                    type="text"
                    value={state.studioInfo.phone}
                    onChange={(e) =>
                      setState({
                        ...state,
                        studioInfo: { ...state.studioInfo, phone: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/70">Contact Email</label>
                  <input
                    type="email"
                    value={state.studioInfo.email}
                    onChange={(e) =>
                      setState({
                        ...state,
                        studioInfo: { ...state.studioInfo, email: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <form
                onSubmit={handlePasswordChange}
                className="space-y-4 rounded-3xl bg-white p-7 shadow-xs"
              >
                <h2 className="text-xl font-semibold">Security & Admin Passcode</h2>
                <p className="text-xs text-black/55">
                  Update your studio admin login passcode anytime.
                </p>
                {passMsg && (
                  <p className="rounded-xl bg-[#f5f5f7] px-3.5 py-2.5 text-xs font-medium text-black">
                    {passMsg}
                  </p>
                )}
                <div>
                  <label className="block text-xs font-medium text-black/70">
                    Current passcode
                  </label>
                  <input
                    type="password"
                    required
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/70">
                    New passcode (min 6 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={nextPass}
                    onChange={(e) => setNextPass(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-black px-5 py-2.5 text-xs font-medium text-white"
                >
                  Update Passcode
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  setPinMsg(null)
                  try {
                    await changeBraiderPin(newBraiderPin)
                    setNewBraiderPin('')
                    setPinMsg('Stylist portal PIN updated.')
                  } catch (err) {
                    setPinMsg(err instanceof Error ? err.message : 'Unable to update PIN')
                  }
                }}
                className="space-y-4 rounded-3xl bg-white p-7 shadow-xs"
              >
                <h3 className="text-lg font-semibold">Stylist / Braider Portal PIN</h3>
                <p className="text-xs text-black/55">
                  Braiders use this PIN to post portfolio pictures directly to their profile
                  (initial default: <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono">NKTeam2026!</code>).
                </p>
                {pinMsg && (
                  <p className="rounded-xl bg-[#f5f5f7] px-3.5 py-2.5 text-xs font-medium text-black">
                    {pinMsg}
                  </p>
                )}
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newBraiderPin}
                  onChange={(e) => setNewBraiderPin(e.target.value)}
                  placeholder="New stylist PIN (min 4 characters)"
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-base sm:text-sm"
                />
                <button
                  type="submit"
                  className="rounded-full bg-black px-5 py-2.5 text-xs font-medium text-white"
                >
                  Update Stylist PIN
                </button>
              </form>

              <div className="rounded-3xl bg-white p-7 shadow-xs">
                <h3 className="text-base font-semibold">Restore Default Salon Data</h3>
                <p className="mt-1 text-xs text-black/55">
                  Reset services, team, updates, and themes back to the starter configuration.
                </p>
                <button
                  type="button"
                  onClick={() => persistState(DEFAULT_SALON_STATE, 'Restored defaults')}
                  className="mt-4 rounded-full border border-black/15 px-5 py-2 text-xs font-medium text-black hover:border-black"
                >
                  Reset to Defaults
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
