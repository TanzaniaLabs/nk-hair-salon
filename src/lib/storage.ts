import {
  DEFAULT_SALON_STATE,
  type BookingRecord,
  type BookingStatus,
  type DiscountOffer,
  type SalonState,
} from '@/data/salon'

const LOCAL_STATE_KEY = 'nk_salon_state_v1'
const LOCAL_BOOKINGS_KEY = 'nk_salon_bookings_v1'
const LOCAL_ADMIN_AUTH_KEY = 'nk_salon_admin_auth_v1'
const LOCAL_ADMIN_PASS_KEY = 'nk_salon_admin_pass_v1'
const DEFAULT_PASSCODE = 'NKSalon2026!'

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

function readLocalState(): SalonState {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY)
    if (!raw) return structuredClone(DEFAULT_SALON_STATE)
    const parsed = JSON.parse(raw) as Partial<SalonState>
    return {
      ...structuredClone(DEFAULT_SALON_STATE),
      ...parsed,
      studioInfo: {
        ...DEFAULT_SALON_STATE.studioInfo,
        ...(parsed.studioInfo ?? {}),
      },
      socials: {
        ...DEFAULT_SALON_STATE.socials,
        ...(parsed.socials ?? {}),
      },
      holidayTheme: {
        ...DEFAULT_SALON_STATE.holidayTheme,
        ...(parsed.holidayTheme ?? {}),
      },
    }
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
  const apiRes = await tryApi<{ state: SalonState }>('/api/salon').catch(() => null)
  if (apiRes?.state) {
    writeLocalState(apiRes.state)
    return apiRes.state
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
        }
      }
      if (res.ok) {
        const data = (await res.json()) as { state: SalonState | null; bookings: BookingRecord[] }
        return {
          authenticated: true,
          state: data.state ?? readLocalState(),
          bookings: data.bookings ?? [],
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
  }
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
