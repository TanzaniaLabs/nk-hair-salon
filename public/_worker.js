const STATE_KEY = 'salon_state_v1'
const BOOKINGS_KEY = 'salon_bookings_v1'
const ADMIN_CONFIG_KEY = 'salon_admin_config_v1'
const SESSION_COOKIE = 'nk_admin_session'
const DEFAULT_PASSCODE = 'NKSalon2026!'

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
  if (!env.SALON_KV) return null
  return env.SALON_KV.get(STATE_KEY, 'json')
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

      const state = (await getSalonState(env)) || { bookedSlotIds: [] }
      const bookedSlotIds = Array.isArray(state.bookedSlotIds) ? state.bookedSlotIds : []
      if (body.slotId && bookedSlotIds.includes(body.slotId)) {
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
        body.slotId && !bookedSlotIds.includes(body.slotId)
          ? [...bookedSlotIds, body.slotId]
          : bookedSlotIds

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

        let nextBookedIds = Array.isArray(state?.bookedSlotIds) ? state.bookedSlotIds : []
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
          if (state) {
            await env.SALON_KV.put(
              STATE_KEY,
              JSON.stringify({ ...state, bookedSlotIds: nextBookedIds }),
            )
          }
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
