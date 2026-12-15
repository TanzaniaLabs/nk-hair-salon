import {
  DEFAULT_SALON_STATE,
  type BookingRecord,
  type BookingStatus,
  type BraiderPhoto,
  type DiscountOffer,
  type OrderStatus,
  type SalonState,
  type ShopOrder,
} from '@/data/salon'

const LOCAL_STATE_KEY = 'nk_salon_state_v1'
const LOCAL_BOOKINGS_KEY = 'nk_salon_bookings_v1'
const LOCAL_ORDERS_KEY = 'nk_salon_orders_v1'
const LOCAL_ADMIN_AUTH_KEY = 'nk_salon_admin_auth_v1'
const LOCAL_ADMIN_PASS_KEY = 'nk_salon_admin_pass_v1'
const LOCAL_BRAIDER_AUTH_KEY = 'nk_salon_braider_auth_v1'
const LOCAL_BRAIDER_PIN_KEY = 'nk_salon_braider_pin_v1'
const DEFAULT_PASSCODE = 'NKSalon2026!'
const DEFAULT_BRAIDER_PIN = 'NKTeam2026!'

export function calcDiscountedPrice(basePrice: number, offer?: DiscountOffer | null): number {
  if (!offer || !offer.active) return basePrice
  if (offer.type === 'percent') {
    const pct = Math.max(0, Math.min(95, offer.amount))
    return Math.max(0, Math.round(basePrice * (1 - pct / 100)))
  }
  return Math.max(0, Math.round(basePrice - offer.amount))
}

export function formatSocialUrl(platform: 'instagram' | 'tiktok' | 'facebook' | 'youtube', raw: string): string {
  const value = raw.trim()
  if (!value) return ''
  if (value.startsWith('http://') || value.startsWith('https://')) return value
  const handle = value.replace(/^@/, '')
  if (platform === 'instagram') return `https://instagram.com/${handle}`
  if (platform === 'tiktok') return `https://tiktok.com/@${handle}`
  if (platform === 'facebook') return `https://facebook.com/${handle}`
  return `https://youtube.com/@${handle}`
}

function normalizeSalonState(parsed: Partial<SalonState> | null | undefined): SalonState {
  const defaults = structuredClone(DEFAULT_SALON_STATE)
  if (!parsed || typeof parsed !== 'object') return defaults
  return {
    studioInfo: {
      ...defaults.studioInfo,
      ...(parsed.studioInfo ?? {}),
    },
    socials: {
      ...defaults.socials,
      ...(parsed.socials ?? {}),
    },
    holidayTheme: {
      ...defaults.holidayTheme,
      ...(parsed.holidayTheme ?? {}),
    },
    heroVideo: {
      ...defaults.heroVideo,
      ...(parsed.heroVideo ?? {}),
    },
    gallery: Array.isArray(parsed.gallery) ? parsed.gallery : defaults.gallery,
    products: Array.isArray(parsed.products)
      ? parsed.products.map((item) => ({
          ...item,
          category:
            (item.category as string) === 'Hair Care' ? 'Hair Products' : item.category,
        }))
      : defaults.products,
    discounts: Array.isArray(parsed.discounts) ? parsed.discounts : defaults.discounts,
    updates: Array.isArray(parsed.updates) ? parsed.updates : defaults.updates,
    services: Array.isArray(parsed.services) ? parsed.services : defaults.services,
    braiders: Array.isArray(parsed.braiders) ? parsed.braiders : defaults.braiders,
    bookedSlotIds: Array.isArray(parsed.bookedSlotIds)
      ? parsed.bookedSlotIds
      : defaults.bookedSlotIds,
  }
}

function readLocalState(): SalonState {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY)
    if (!raw) return structuredClone(DEFAULT_SALON_STATE)
    return normalizeSalonState(JSON.parse(raw) as Partial<SalonState>)
  } catch {
    return structuredClone(DEFAULT_SALON_STATE)
  }
}

function writeLocalState(state: SalonState): void {
  localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state))
}

function readLocalBookings(): BookingRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY)
    return raw ? (JSON.parse(raw) as BookingRecord[]) : []
  } catch {
    return []
  }
}

function writeLocalBookings(bookings: BookingRecord[]): void {
  localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings))
}

function readLocalOrders(): ShopOrder[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY)
    return raw ? (JSON.parse(raw) as ShopOrder[]) : []
  } catch {
    return []
  }
}

function writeLocalOrders(orders: ShopOrder[]): void {
  localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders))
}

async function tryApi<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(input, {
      credentials: 'include',
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    })
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      return null
    }
    const data = (await res.json()) as T & { error?: string }
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`)
    }
    return data
  } catch (err) {
    if (err instanceof TypeError) return null
    throw err
  }
}

export async function fetchPublicSalon(): Promise<SalonState> {
  const apiRes = await tryApi<{ state: Partial<SalonState> | null }>('/api/salon').catch(() => null)
  if (apiRes?.state) {
    const normalized = normalizeSalonState(apiRes.state)
    writeLocalState(normalized)
    return normalized
  }
  return readLocalState()
}

export type CreateBookingPayload = Omit<BookingRecord, 'id' | 'createdAt' | 'status'>

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<{ booking: BookingRecord; bookedSlotIds: string[] }> {
  const apiRes = await tryApi<{ booking: BookingRecord; bookedSlotIds: string[] }>(
    '/api/bookings',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  ).catch((err) => {
    if (err instanceof Error && !err.message.includes('404')) throw err
    return null
  })

  if (apiRes?.booking) {
    return apiRes
  }

  const state = readLocalState()
  const booking: BookingRecord = {
    ...payload,
    id: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
  }
  const bookings = [booking, ...readLocalBookings()]
  writeLocalBookings(bookings)

  if (payload.slotId && !state.bookedSlotIds.includes(payload.slotId)) {
    state.bookedSlotIds = [...state.bookedSlotIds, payload.slotId]
    writeLocalState(state)
  }

  return { booking, bookedSlotIds: state.bookedSlotIds }
}

export async function adminLogin(passcode: string): Promise<boolean> {
  const apiRes = await tryApi<{ authenticated: boolean }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  }).catch((err) => {
    if (err instanceof Error && err.message.toLowerCase().includes('invalid')) {
      throw err
    }
    return null
  })

  if (apiRes?.authenticated) {
    return true
  }

  const savedPass = localStorage.getItem(LOCAL_ADMIN_PASS_KEY) || DEFAULT_PASSCODE
  if (passcode === savedPass) {
    localStorage.setItem(LOCAL_ADMIN_AUTH_KEY, 'true')
    return true
  }
  throw new Error('Invalid admin passcode')
}

export async function adminLogout(): Promise<void> {
  await tryApi('/api/admin/logout', { method: 'POST' }).catch(() => null)
  localStorage.removeItem(LOCAL_ADMIN_AUTH_KEY)
}

export async function fetchAdminDashboard(): Promise<{
  authenticated: boolean
  state: SalonState
  bookings: BookingRecord[]
  orders: ShopOrder[]
}> {
  try {
    const res = await fetch('/api/admin/dashboard', { credentials: 'include' })
    const contentType = res.headers.get('content-type') ?? ''
    if (contentType.includes('application/json')) {
      if (res.status === 401) {
        return {
          authenticated: false,
          state: readLocalState(),
          bookings: [],
          orders: [],
        }
      }
      if (res.ok) {
        const data = (await res.json()) as {
          state: Partial<SalonState> | null
          bookings: BookingRecord[]
          orders?: ShopOrder[]
        }
        return {
          authenticated: true,
          state: data.state ? normalizeSalonState(data.state) : readLocalState(),
          bookings: data.bookings ?? [],
          orders: data.orders ?? [],
        }
      }
    }
  } catch {
    // Fallback to localStorage in offline Vite dev
  }

  const isLocalAuthed = localStorage.getItem(LOCAL_ADMIN_AUTH_KEY) === 'true'
  return {
    authenticated: isLocalAuthed,
    state: readLocalState(),
    bookings: isLocalAuthed ? readLocalBookings() : [],
    orders: isLocalAuthed ? readLocalOrders() : [],
  }
}

export type CreateShopOrderPayload = Omit<ShopOrder, 'id' | 'createdAt' | 'status'>

export async function createShopOrder(payload: CreateShopOrderPayload): Promise<ShopOrder> {
  const apiRes = await tryApi<{ order: ShopOrder }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  }).catch((err) => {
    if (err instanceof Error && !err.message.includes('404')) throw err
    return null
  })

  if (apiRes?.order) {
    return apiRes.order
  }

  const order: ShopOrder = {
    ...payload,
    id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
  }
  const orders = [order, ...readLocalOrders()]
  writeLocalOrders(orders)
  return order
}

export async function updateAdminOrder(
  orderId: string,
  action: { status?: OrderStatus; delete?: boolean },
): Promise<ShopOrder[]> {
  const apiRes = await tryApi<{ orders: ShopOrder[] }>('/api/admin/orders', {
    method: 'PATCH',
    body: JSON.stringify({ orderId, ...action }),
  }).catch((err) => {
    if (err instanceof Error && err.message.includes('Unauthorized')) throw err
    return null
  })

  if (apiRes?.orders) {
    return apiRes.orders
  }

  const existing = readLocalOrders()
  const next = action.delete
    ? existing.filter((o) => o.id !== orderId)
    : existing.map((o) => (o.id === orderId && action.status ? { ...o, status: action.status } : o))
  writeLocalOrders(next)
  return next
}

export async function saveAdminState(nextState: SalonState): Promise<SalonState> {
  writeLocalState(nextState)
  const apiRes = await tryApi<{ state: SalonState }>('/api/admin/state', {
    method: 'PUT',
    body: JSON.stringify({ state: nextState }),
  }).catch((err) => {
    if (err instanceof Error && err.message.includes('Unauthorized')) throw err
    return null
  })
  return apiRes?.state ?? nextState
}

export async function updateAdminBooking(
  bookingId: string,
  action: { status?: BookingStatus; delete?: boolean },
): Promise<{ bookings: BookingRecord[]; bookedSlotIds: string[] }> {
  const apiRes = await tryApi<{ bookings: BookingRecord[]; bookedSlotIds: string[] }>(
    '/api/admin/bookings',
    {
      method: 'PATCH',
      body: JSON.stringify({ bookingId, ...action }),
    },
  ).catch((err) => {
    if (err instanceof Error && err.message.includes('Unauthorized')) throw err
    return null
  })

  if (apiRes) {
    return apiRes
  }

  const state = readLocalState()
  const existing = readLocalBookings()
  const target = existing.find((item) => item.id === bookingId)
  let nextBookings = existing

  if (action.delete) {
    nextBookings = existing.filter((item) => item.id !== bookingId)
  } else if (action.status && target) {
    nextBookings = existing.map((item) =>
      item.id === bookingId ? { ...item, status: action.status! } : item,
    )
  }

  if (target?.slotId) {
    if (action.delete || action.status === 'cancelled') {
      state.bookedSlotIds = state.bookedSlotIds.filter((id) => id !== target.slotId)
    } else if (action.status === 'confirmed' || action.status === 'pending') {
      if (!state.bookedSlotIds.includes(target.slotId)) {
        state.bookedSlotIds = [...state.bookedSlotIds, target.slotId]
      }
    }
    writeLocalState(state)
  }

  writeLocalBookings(nextBookings)
  return { bookings: nextBookings, bookedSlotIds: state.bookedSlotIds }
}

export async function changeAdminPassword(
  currentPasscode: string,
  newPasscode: string,
): Promise<void> {
  const apiRes = await tryApi<{ updated: boolean }>('/api/admin/password', {
    method: 'POST',
    body: JSON.stringify({ currentPasscode, newPasscode }),
  }).catch((err) => {
    if (err instanceof Error && (err.message.includes('Invalid') || err.message.includes('Unauthorized'))) {
      throw err
    }
    return null
  })

  if (apiRes?.updated) return

  const saved = localStorage.getItem(LOCAL_ADMIN_PASS_KEY) || DEFAULT_PASSCODE
  if (currentPasscode !== saved) {
    throw new Error('Invalid current passcode')
  }
  localStorage.setItem(LOCAL_ADMIN_PASS_KEY, newPasscode)
}

export async function changeBraiderPin(newPin: string): Promise<void> {
  const apiRes = await tryApi<{ updated: boolean }>('/api/admin/braider-pin', {
    method: 'POST',
    body: JSON.stringify({ newPin }),
  }).catch((err) => {
    if (err instanceof Error && err.message.includes('Unauthorized')) throw err
    return null
  })
  if (apiRes?.updated) return
  localStorage.setItem(LOCAL_BRAIDER_PIN_KEY, newPin)
}

export async function compressImageFile(file: File, maxDim = 1400): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file
  }
  const bitmapUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = bitmapUrl
    })
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85),
    )
    if (!blob) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}

export async function readVideoDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file)
  try {
    return await new Promise<number>((resolve) => {
      const video = document.createElement('video')
      video.preload = 'metadata'
      video.onloadedmetadata = () => {
        resolve(Number.isFinite(video.duration) ? Math.round(video.duration) : 0)
      }
      video.onerror = () => resolve(0)
      video.src = url
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export async function uploadMediaFile(
  file: File,
): Promise<{ id: string; url: string; contentType: string; size: number }> {
  const prepared = file.type.startsWith('image/') ? await compressImageFile(file) : file
  if (prepared.size > 24 * 1024 * 1024) {
    throw new Error('File is over 24 MB. Please trim or compress it before uploading.')
  }

  const form = new FormData()
  form.append('file', prepared, prepared.name)

  try {
    const res = await fetch('/api/media/upload', {
      method: 'POST',
      credentials: 'include',
      body: form,
    })
    const contentType = res.headers.get('content-type') ?? ''
    if (contentType.includes('application/json')) {
      const data = (await res.json()) as {
        id?: string
        url?: string
        contentType?: string
        size?: number
        error?: string
      }
      if (!res.ok) {
        throw new Error(data.error || `Upload failed (${res.status})`)
      }
      if (data.url && data.id) {
        return {
          id: data.id,
          url: data.url,
          contentType: data.contentType || prepared.type,
          size: data.size || prepared.size,
        }
      }
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch')) {
      throw err
    }
  }

  // Offline local Vite fallback
  const localUrl = prepared.type.startsWith('video/')
    ? URL.createObjectURL(prepared)
    : await fileToDataUrl(prepared)
  return {
    id: `local_${Date.now()}`,
    url: localUrl,
    contentType: prepared.type,
    size: prepared.size,
  }
}

export async function deleteMediaFile(mediaId?: string): Promise<void> {
  if (!mediaId || mediaId.startsWith('local_')) return
  await fetch(`/api/media/${encodeURIComponent(mediaId)}`, {
    method: 'DELETE',
    credentials: 'include',
  }).catch(() => null)
}

export async function braiderLogin(braiderId: string, pin: string): Promise<boolean> {
  const apiRes = await tryApi<{ authenticated: boolean }>('/api/braider/login', {
    method: 'POST',
    body: JSON.stringify({ braiderId, pin }),
  }).catch((err) => {
    if (err instanceof Error && err.message.toLowerCase().includes('invalid')) throw err
    return null
  })
  if (apiRes?.authenticated) return true

  const savedPin = localStorage.getItem(LOCAL_BRAIDER_PIN_KEY) || DEFAULT_BRAIDER_PIN
  const savedAdmin = localStorage.getItem(LOCAL_ADMIN_PASS_KEY) || DEFAULT_PASSCODE
  if (pin === savedPin || pin === savedAdmin) {
    localStorage.setItem(LOCAL_BRAIDER_AUTH_KEY, braiderId)
    return true
  }
  throw new Error('Invalid stylist PIN')
}

export async function getBraiderSession(): Promise<{ authenticated: boolean; braiderId: string | null }> {
  const apiRes = await tryApi<{ authenticated: boolean; braiderId: string | null }>(
    '/api/braider/session',
  ).catch(() => null)
  if (apiRes) return apiRes
  const localId = localStorage.getItem(LOCAL_BRAIDER_AUTH_KEY)
  return { authenticated: Boolean(localId), braiderId: localId }
}

export async function braiderLogout(): Promise<void> {
  await tryApi('/api/braider/logout', { method: 'POST' }).catch(() => null)
  localStorage.removeItem(LOCAL_BRAIDER_AUTH_KEY)
}

export async function addBraiderPortfolioPhoto(
  braiderId: string,
  photo: BraiderPhoto,
): Promise<SalonState> {
  const apiRes = await tryApi<{ state: SalonState }>('/api/braider/portfolio', {
    method: 'POST',
    body: JSON.stringify({ braiderId, photo }),
  }).catch((err) => {
    if (err instanceof Error && (err.message.includes('Unauthorized') || err.message.includes('initialized'))) {
      throw err
    }
    return null
  })
  if (apiRes?.state) {
    writeLocalState(apiRes.state)
    return apiRes.state
  }

  const state = readLocalState()
  const nextState: SalonState = {
    ...state,
    braiders: state.braiders.map((b) =>
      b.id === braiderId ? { ...b, portfolio: [photo, ...(b.portfolio ?? [])] } : b,
    ),
  }
  writeLocalState(nextState)
  return nextState
}

export async function deleteBraiderPortfolioPhoto(
  braiderId: string,
  photoId: string,
  mediaId?: string,
): Promise<SalonState> {
  await deleteMediaFile(mediaId)
  const apiRes = await tryApi<{ state: SalonState }>('/api/braider/portfolio', {
    method: 'DELETE',
    body: JSON.stringify({ braiderId, photoId }),
  }).catch(() => null)
  if (apiRes?.state) {
    writeLocalState(apiRes.state)
    return apiRes.state
  }

  const state = readLocalState()
  const nextState: SalonState = {
    ...state,
    braiders: state.braiders.map((b) =>
      b.id === braiderId
        ? { ...b, portfolio: (b.portfolio ?? []).filter((p) => p.id !== photoId) }
        : b,
    ),
  }
  writeLocalState(nextState)
  return nextState
}
