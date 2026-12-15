const STATE_KEY = 'salon_state_v1'
const BOOKINGS_KEY = 'salon_bookings_v1'
const ADMIN_CONFIG_KEY = 'salon_admin_config_v1'
const SESSION_COOKIE = 'nk_admin_session'
const DEFAULT_PASSCODE = 'NKSalon2026!'

const DEFAULT_STATE = {
  studioInfo: {
    salonName: 'NK HAIR SALON',
    tagline: 'Beauty begins with you.',
    heroEyebrow: 'NK HAIR SALON',
    cityLabel: 'NK HAIR SALON, Atlanta',
    address: 'Atlanta, GA · By Appointment',
    hours: 'Tue–Sat: 9:00 AM – 7:00 PM',
    phone: '(404) 555-0188',
    email: 'hello@nkhairsalon.com',
  },
  socials: {
    instagram: '@nkhairsalon',
    tiktok: '@nkhairsalon',
    facebook: 'nkhairsalon',
    youtube: '',
  },
  holidayTheme: {
    presetId: 'christmas',
    enabled: true,
    badge: 'Holiday Wishes',
    headline: 'Warmest Holiday Wishes from NK HAIR SALON.',
    message:
      'Celebrate the festive season with glowing protective styles. Book early for December & holiday appointments.',
    accentBg: 'bg-[#e7efe9]',
    accentText: 'text-[#1c5637]',
    bannerBg: 'bg-[#133824] text-white',
  },
  discounts: [
    {
      id: 'opening-20',
      title: 'Grand Opening Offer',
      code: 'NKOPEN20',
      type: 'percent',
      amount: 20,
      description: 'Enjoy 20% off your first protective style or natural care visit when we open.',
      bannerText: 'Grand Opening Special — 20% off with code NKOPEN20',
      active: true,
      showBanner: true,
    },
  ],
  updates: [
    {
      id: 'upd-opening',
      title: 'Now accepting opening appointments',
      message:
        'Our chairs are open for December bookings! Reserve early and apply code NKOPEN20 at checkout for 20% off.',
      tag: 'Studio News',
      dateLabel: 'Dec 15, 2026',
      pinned: true,
      active: true,
    },
    {
      id: 'upd-scalp',
      title: 'Complimentary scalp consultation',
      message:
        'Every braiding and loc appointment begins with a personalized moisture and tension check.',
      tag: 'Care Ritual',
      dateLabel: 'Dec 2026',
      pinned: false,
      active: true,
    },
  ],
  services: [
    {
      id: 'knotless-braids',
      number: '01',
      name: 'Knotless Braids',
      description: 'Lightweight, low-tension braids with clean parting and a natural finish.',
      durationMin: 240,
      priceFrom: 220,
      tone: 'dark',
      active: true,
    },
    {
      id: 'boho-braids',
      number: '02',
      name: 'Boho Braids',
      description: 'Soft, dimensional braids finished with free-flowing textured pieces.',
      durationMin: 300,
      priceFrom: 280,
      tone: 'light',
      active: true,
    },
    {
      id: 'stitch-cornrows',
      number: '03',
      name: 'Stitch Cornrows',
      description: 'Precise, sculptural cornrows designed for comfort and a polished finish.',
      durationMin: 180,
      priceFrom: 160,
      tone: 'warm',
      active: true,
    },
    {
      id: 'fulani-braids',
      number: '04',
      name: 'Fulani Braids',
      description: 'A modern interpretation of classic Fulani patterns with customizable details.',
      durationMin: 240,
      priceFrom: 240,
      tone: 'warm',
      active: true,
    },
    {
      id: 'loc-maintenance',
      number: '05',
      name: 'Loc Maintenance',
      description: 'Healthy retwisting, cleansing, and finishing tailored to your loc journey.',
      durationMin: 120,
      priceFrom: 120,
      tone: 'warm',
      active: true,
    },
    {
      id: 'natural-styling',
      number: '06',
      name: 'Natural Styling',
      description: 'Texture-led twists, sets, and sculpted styles with lasting definition.',
      durationMin: 90,
      priceFrom: 95,
      tone: 'warm',
      active: true,
    },
  ],
  braiders: [
    {
      id: 'amara-james',
      name: 'Amara James',
      role: 'Master Braider',
      shortBio:
        'Amara creates polished, low-tension protective styles with a focus on clean parting and ease.',
      fullBio:
        'Amara creates polished, low-tension protective styles with a focus on clean parting, scalp comfort, and effortless longevity.',
      specialties: ['Knotless Braids', 'Stitch Cornrows', 'Fulani Braids'],
      phone: '(404) 555-0142',
      email: 'amara@nkhairsalon.com',
      social: '@amarabraids',
      studio: 'NK HAIR SALON, Atlanta',
      backdropClass:
        'bg-[radial-gradient(circle_at_30%_25%,#fff7ef_0%,#e7cbb6_55%,#c58d74_100%)]',
      active: true,
      slots: [
        { id: 'amara-1', dateLabel: 'Tue, Dec 15', timeLabel: '3:00 PM', isoStart: '2026-12-15T15:00:00', available: true },
        { id: 'amara-2', dateLabel: 'Wed, Dec 16', timeLabel: '11:00 AM', isoStart: '2026-12-16T11:00:00', available: false },
        { id: 'amara-3', dateLabel: 'Wed, Dec 16', timeLabel: '4:00 PM', isoStart: '2026-12-16T16:00:00', available: true },
        { id: 'amara-4', dateLabel: 'Thu, Dec 17', timeLabel: '10:00 AM', isoStart: '2026-12-17T10:00:00', available: true },
        { id: 'amara-5', dateLabel: 'Thu, Dec 17', timeLabel: '3:00 PM', isoStart: '2026-12-17T15:00:00', available: true },
        { id: 'amara-6', dateLabel: 'Fri, Dec 18', timeLabel: '12:00 PM', isoStart: '2026-12-18T12:00:00', available: false },
        { id: 'amara-7', dateLabel: 'Fri, Dec 18', timeLabel: '5:00 PM', isoStart: '2026-12-18T17:00:00', available: true },
        { id: 'amara-8', dateLabel: 'Sat, Dec 19', timeLabel: '11:00 AM', isoStart: '2026-12-19T11:00:00', available: true },
      ],
    },
    {
      id: 'nia-brooks',
      name: 'Nia Brooks',
      role: 'Protective Style Artist',
      shortBio:
        'Nia blends modern shape with traditional technique, creating expressive styles that protect natural hair.',
      fullBio:
        'Nia blends modern shape with traditional technique, creating expressive styles that protect natural hair without compromising ease.',
      specialties: ['Fulani Braids', 'Boho Braids', 'Natural Styling'],
      phone: '(404) 555-0188',
      email: 'nia@nkhairsalon.com',
      social: '@nianaturally',
      studio: 'NK HAIR SALON, Atlanta',
      backdropClass:
        'bg-[radial-gradient(circle_at_30%_25%,#fffaf2_0%,#eedcc7_55%,#d5b08f_100%)]',
      active: true,
      slots: [
        { id: 'nia-1', dateLabel: 'Tue, Dec 15', timeLabel: '7:00 PM', isoStart: '2026-12-15T19:00:00', available: true },
        { id: 'nia-2', dateLabel: 'Wed, Dec 16', timeLabel: '3:00 PM', isoStart: '2026-12-16T15:00:00', available: false },
        { id: 'nia-3', dateLabel: 'Wed, Dec 16', timeLabel: '7:00 PM', isoStart: '2026-12-16T19:00:00', available: true },
        { id: 'nia-4', dateLabel: 'Thu, Dec 17', timeLabel: '3:00 PM', isoStart: '2026-12-17T15:00:00', available: true },
        { id: 'nia-5', dateLabel: 'Thu, Dec 17', timeLabel: '7:00 PM', isoStart: '2026-12-17T19:00:00', available: false },
        { id: 'nia-6', dateLabel: 'Fri, Dec 18', timeLabel: '3:00 PM', isoStart: '2026-12-18T15:00:00', available: true },
        { id: 'nia-7', dateLabel: 'Fri, Dec 18', timeLabel: '7:00 PM', isoStart: '2026-12-18T19:00:00', available: true },
        { id: 'nia-8', dateLabel: 'Sat, Dec 19', timeLabel: '3:00 PM', isoStart: '2026-12-19T15:00:00', available: true },
      ],
    },
    {
      id: 'zuri-ellis',
      name: 'Zuri Ellis',
      role: 'Texture & Loc Specialist',
      shortBio:
        'Zuri specializes in healthy loc care and dimensional texture work with lasting definition.',
      fullBio:
        'Zuri specializes in healthy loc care and dimensional texture work, pairing scalp-first hydration rituals with refined finishes.',
      specialties: ['Loc Maintenance', 'Natural Styling', 'Knotless Braids'],
      phone: '(404) 555-0196',
      email: 'zuri@nkhairsalon.com',
      social: '@zurilocs',
      studio: 'NK HAIR SALON, Atlanta',
      backdropClass:
        'bg-[radial-gradient(circle_at_30%_25%,#fff7ef_0%,#e2c3ac_50%,#a86f54_100%)]',
      active: true,
      slots: [
        { id: 'zuri-1', dateLabel: 'Tue, Dec 15', timeLabel: '5:00 PM', isoStart: '2026-12-15T17:00:00', available: true },
        { id: 'zuri-2', dateLabel: 'Wed, Dec 16', timeLabel: '1:00 PM', isoStart: '2026-12-16T13:00:00', available: true },
        { id: 'zuri-3', dateLabel: 'Wed, Dec 16', timeLabel: '5:00 PM', isoStart: '2026-12-16T17:00:00', available: false },
        { id: 'zuri-4', dateLabel: 'Thu, Dec 17', timeLabel: '1:00 PM', isoStart: '2026-12-17T13:00:00', available: true },
        { id: 'zuri-5', dateLabel: 'Thu, Dec 17', timeLabel: '6:00 PM', isoStart: '2026-12-17T18:00:00', available: true },
        { id: 'zuri-6', dateLabel: 'Fri, Dec 18', timeLabel: '2:00 PM', isoStart: '2026-12-18T14:00:00', available: true },
        { id: 'zuri-7', dateLabel: 'Fri, Dec 18', timeLabel: '6:00 PM', isoStart: '2026-12-18T18:00:00', available: false },
        { id: 'zuri-8', dateLabel: 'Sat, Dec 19', timeLabel: '1:00 PM', isoStart: '2026-12-19T13:00:00', available: true },
      ],
    },
  ],
  bookedSlotIds: [],
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...headers,
    },
  })
}

function toHex(buffer) {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function randomHex(bytes = 16) {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return toHex(arr)
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return toHex(buf)
}

async function signValue(secret, payload) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return toHex(sig)
}

function parseCookies(cookieHeader) {
  const out = {}
  if (!cookieHeader) return out
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim())
    }
  }
  return out
}

async function getAdminConfig(env) {
  if (!env.SALON_KV) {
    const salt = 'local-dev-salt'
    return {
      salt,
      passHash: await sha256Hex(`${salt}:${DEFAULT_PASSCODE}`),
      hmacSecret: 'local-dev-hmac-secret',
    }
  }
  const existing = await env.SALON_KV.get(ADMIN_CONFIG_KEY, 'json')
  if (existing && existing.passHash && existing.hmacSecret) {
    return existing
  }
  const salt = randomHex(16)
  const initialPass = env.ADMIN_PASSCODE || DEFAULT_PASSCODE
  const config = {
    salt,
    passHash: await sha256Hex(`${salt}:${initialPass}`),
    hmacSecret: randomHex(32),
  }
  await env.SALON_KV.put(ADMIN_CONFIG_KEY, JSON.stringify(config))
  return config
}

async function isAuthenticated(request, env) {
  const cookies = parseCookies(request.headers.get('Cookie'))
  const token = cookies[SESSION_COOKIE]
  if (!token) return false
  const [payloadB64, sig] = token.split('.')
  if (!payloadB64 || !sig) return false
  try {
    const config = await getAdminConfig(env)
    const expected = await signValue(config.hmacSecret, payloadB64)
    if (expected !== sig) return false
    const payload = JSON.parse(atob(payloadB64))
    return typeof payload.exp === 'number' && payload.exp > Date.now()
  } catch {
    return false
  }
}

async function getSalonState(env) {
  if (!env.SALON_KV) return DEFAULT_STATE
  const stored = await env.SALON_KV.get(STATE_KEY, 'json')
  if (!stored) {
    await env.SALON_KV.put(STATE_KEY, JSON.stringify(DEFAULT_STATE))
    return DEFAULT_STATE
  }
  return { ...DEFAULT_STATE, ...stored }
}

async function getBookings(env) {
  if (!env.SALON_KV) return []
  const stored = await env.SALON_KV.get(BOOKINGS_KEY, 'json')
  return Array.isArray(stored) ? stored : []
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/api/health') {
      return json({ ok: true, hasKv: Boolean(env.SALON_KV) })
    }

    if (url.pathname === '/api/salon' && request.method === 'GET') {
      const state = await getSalonState(env)
      return json({ state })
    }

    if (url.pathname === '/api/bookings' && request.method === 'POST') {
      let body
      try {
        body = await request.json()
      } catch {
        return json({ error: 'Invalid JSON payload' }, 400)
      }
      if (!body.clientName || !body.clientEmail || !body.serviceId || !body.braiderId) {
        return json({ error: 'Missing required booking fields' }, 400)
      }

      const state = await getSalonState(env)
      if (body.slotId && state.bookedSlotIds.includes(body.slotId)) {
        return json({ error: 'This time slot has already been reserved.' }, 409)
      }

      const booking = {
        ...body,
        id: `bk_${Date.now()}_${randomHex(3)}`,
        createdAt: new Date().toISOString(),
        status: 'pending',
      }

      const bookings = await getBookings(env)
      const nextBookings = [booking, ...bookings]
      const nextBookedIds =
        body.slotId && !state.bookedSlotIds.includes(body.slotId)
          ? [...state.bookedSlotIds, body.slotId]
          : state.bookedSlotIds

      if (env.SALON_KV) {
        await env.SALON_KV.put(BOOKINGS_KEY, JSON.stringify(nextBookings))
        await env.SALON_KV.put(
          STATE_KEY,
          JSON.stringify({ ...state, bookedSlotIds: nextBookedIds }),
        )
      }

      return json({ booking, bookedSlotIds: nextBookedIds }, 201)
    }

    if (url.pathname === '/api/admin/login' && request.method === 'POST') {
      let body
      try {
        body = await request.json()
      } catch {
        return json({ error: 'Invalid JSON' }, 400)
      }
      const config = await getAdminConfig(env)
      const candidateHash = await sha256Hex(`${config.salt}:${String(body.passcode || '')}`)
      if (candidateHash !== config.passHash) {
        return json({ error: 'Invalid admin passcode' }, 401)
      }

      const payloadB64 = btoa(
        JSON.stringify({ role: 'admin', exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }),
      )
      const sig = await signValue(config.hmacSecret, payloadB64)
      const cookie = `${SESSION_COOKIE}=${encodeURIComponent(`${payloadB64}.${sig}`)}; HttpOnly; Path=/; SameSite=Lax; Secure; Max-Age=${7 * 24 * 60 * 60}`

      return json({ authenticated: true }, 200, { 'Set-Cookie': cookie })
    }

    if (url.pathname === '/api/admin/logout' && request.method === 'POST') {
      return json(
        { authenticated: false },
        200,
        {
          'Set-Cookie': `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Secure; Max-Age=0`,
        },
      )
    }

    if (url.pathname.startsWith('/api/admin/')) {
      const authed = await isAuthenticated(request, env)
      if (!authed) {
        return json({ error: 'Unauthorized' }, 401)
      }

      if (url.pathname === '/api/admin/dashboard' && request.method === 'GET') {
        const [state, bookings] = await Promise.all([getSalonState(env), getBookings(env)])
        return json({ state, bookings })
      }

      if (url.pathname === '/api/admin/state' && request.method === 'PUT') {
        let body
        try {
          body = await request.json()
        } catch {
          return json({ error: 'Invalid JSON' }, 400)
        }
        if (!body.state) return json({ error: 'Missing state' }, 400)
        if (env.SALON_KV) {
          await env.SALON_KV.put(STATE_KEY, JSON.stringify(body.state))
        }
        return json({ state: body.state })
      }

      if (url.pathname === '/api/admin/bookings' && request.method === 'PATCH') {
        let body
        try {
          body = await request.json()
        } catch {
          return json({ error: 'Invalid JSON' }, 400)
        }
        const [state, bookings] = await Promise.all([getSalonState(env), getBookings(env)])
        const target = bookings.find((b) => b.id === body.bookingId)
        let nextBookings = bookings
        if (body.delete) {
          nextBookings = bookings.filter((b) => b.id !== body.bookingId)
        } else if (body.status && target) {
          nextBookings = bookings.map((b) =>
            b.id === body.bookingId ? { ...b, status: body.status } : b,
          )
        }

        let nextBookedIds = state.bookedSlotIds || []
        if (target && target.slotId) {
          if (body.delete || body.status === 'cancelled') {
            nextBookedIds = nextBookedIds.filter((id) => id !== target.slotId)
          } else if (body.status === 'confirmed' || body.status === 'pending') {
            if (!nextBookedIds.includes(target.slotId)) {
              nextBookedIds = [...nextBookedIds, target.slotId]
            }
          }
        }

        if (env.SALON_KV) {
          await env.SALON_KV.put(BOOKINGS_KEY, JSON.stringify(nextBookings))
          await env.SALON_KV.put(
            STATE_KEY,
            JSON.stringify({ ...state, bookedSlotIds: nextBookedIds }),
          )
        }
        return json({ bookings: nextBookings, bookedSlotIds: nextBookedIds })
      }

      if (url.pathname === '/api/admin/password' && request.method === 'POST') {
        let body
        try {
          body = await request.json()
        } catch {
          return json({ error: 'Invalid JSON' }, 400)
        }
        const config = await getAdminConfig(env)
        const currentHash = await sha256Hex(`${config.salt}:${String(body.currentPasscode || '')}`)
        if (currentHash !== config.passHash) {
          return json({ error: 'Invalid current passcode' }, 401)
        }
        if (!body.newPasscode || String(body.newPasscode).length < 6) {
          return json({ error: 'New passcode must be at least 6 characters' }, 400)
        }
        const newSalt = randomHex(16)
        const updatedConfig = {
          ...config,
          salt: newSalt,
          passHash: await sha256Hex(`${newSalt}:${String(body.newPasscode)}`),
        }
        if (env.SALON_KV) {
          await env.SALON_KV.put(ADMIN_CONFIG_KEY, JSON.stringify(updatedConfig))
        }
        return json({ updated: true })
      }
    }

    const assetResponse = await env.ASSETS.fetch(request)
    if (
      assetResponse.status === 404 &&
      request.method === 'GET' &&
      (request.headers.get('Accept') || '').includes('text/html')
    ) {
      return env.ASSETS.fetch(new URL('/index.html', request.url))
    }
    return assetResponse
  },
}
