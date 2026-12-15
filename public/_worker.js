const STATE_KEY = 'salon_state_v1'
const BOOKINGS_KEY = 'salon_bookings_v1'
const ORDERS_KEY = 'salon_orders_v1'
const ADMIN_CONFIG_KEY = 'salon_admin_config_v1'
const SESSION_COOKIE = 'nk_admin_session'
const BRAIDER_COOKIE = 'nk_braider_session'
const DEFAULT_PASSCODE = 'NKSalon2026!'
const DEFAULT_BRAIDER_PIN = 'NKTeam2026!'
const MAX_MEDIA_BYTES = 24 * 1024 * 1024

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
      braiderPinHash: await sha256Hex(`${salt}:${DEFAULT_BRAIDER_PIN}`),
      hmacSecret: 'local-dev-hmac-secret',
    }
  }
  const existing = await env.SALON_KV.get(ADMIN_CONFIG_KEY, 'json')
  if (existing && existing.passHash && existing.hmacSecret) {
    if (!existing.braiderPinHash) {
      existing.braiderPinHash = await sha256Hex(`${existing.salt}:${DEFAULT_BRAIDER_PIN}`)
      await env.SALON_KV.put(ADMIN_CONFIG_KEY, JSON.stringify(existing))
    }
    return existing
  }
  const salt = randomHex(16)
  const initialPass = env.ADMIN_PASSCODE || DEFAULT_PASSCODE
  const config = {
    salt,
    passHash: await sha256Hex(`${salt}:${initialPass}`),
    braiderPinHash: await sha256Hex(`${salt}:${DEFAULT_BRAIDER_PIN}`),
    hmacSecret: randomHex(32),
  }
  await env.SALON_KV.put(ADMIN_CONFIG_KEY, JSON.stringify(config))
  return config
}

async function verifySignedCookie(request, env, cookieName, expectedRole) {
  const cookies = parseCookies(request.headers.get('Cookie'))
  const token = cookies[cookieName]
  if (!token) return null
  const [payloadB64, sig] = token.split('.')
  if (!payloadB64 || !sig) return null
  try {
    const config = await getAdminConfig(env)
    const expected = await signValue(config.hmacSecret, payloadB64)
    if (expected !== sig) return null
    const payload = JSON.parse(atob(payloadB64))
    if (typeof payload.exp !== 'number' || payload.exp <= Date.now()) return null
    if (expectedRole && payload.role !== expectedRole) return null
    return payload
  } catch {
    return null
  }
}

async function isAuthenticated(request, env) {
  return Boolean(await verifySignedCookie(request, env, SESSION_COOKIE, 'admin'))
}

async function getBraiderSession(request, env) {
  return verifySignedCookie(request, env, BRAIDER_COOKIE, 'braider')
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

async function getOrders(env) {
  if (!env.SALON_KV) return []
  const stored = await env.SALON_KV.get(ORDERS_KEY, 'json')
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

    if (url.pathname.startsWith('/api/media/') && request.method === 'GET') {
      const mediaId = url.pathname.slice('/api/media/'.length).replace(/[^a-zA-Z0-9_-]/g, '')
      if (!mediaId || !env.SALON_KV) {
        return new Response('Not found', { status: 404 })
      }
      const { value, metadata } = await env.SALON_KV.getWithMetadata(`media:${mediaId}`, 'arrayBuffer')
      if (!value) {
        return new Response('Media not found', { status: 404 })
      }
      const total = value.byteLength
      const contentType = (metadata && metadata.contentType) || 'application/octet-stream'
      const rangeHeader = request.headers.get('Range')

      if (rangeHeader && rangeHeader.startsWith('bytes=')) {
        const [rawStart, rawEnd] = rangeHeader.slice(6).split('-')
        let start = rawStart ? parseInt(rawStart, 10) : 0
        let end = rawEnd ? parseInt(rawEnd, 10) : total - 1
        if (Number.isNaN(start) || start < 0) start = 0
        if (Number.isNaN(end) || end >= total) end = total - 1
        if (start > end || start >= total) {
          return new Response(null, {
            status: 416,
            headers: { 'Content-Range': `bytes */${total}` },
          })
        }
        const chunk = value.slice(start, end + 1)
        return new Response(chunk, {
          status: 206,
          headers: {
            'Content-Type': contentType,
            'Content-Range': `bytes ${start}-${end}/${total}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(chunk.byteLength),
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        })
      }

      return new Response(value, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(total),
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    }

    if (url.pathname === '/api/media/upload' && request.method === 'POST') {
      const adminAuthed = await isAuthenticated(request, env)
      const braiderSession = await getBraiderSession(request, env)
      if (!adminAuthed && !braiderSession) {
        return json({ error: 'Sign in as Admin or Stylist to upload media' }, 401)
      }
      if (!env.SALON_KV) {
        return json({ error: 'Media storage is not configured' }, 500)
      }

      let form
      try {
        form = await request.formData()
      } catch {
        return json({ error: 'Expected multipart/form-data upload' }, 400)
      }
      const file = form.get('file')
      if (!file || typeof file === 'string') {
        return json({ error: 'Missing file' }, 400)
      }

      const contentType = file.type || 'application/octet-stream'
      if (!contentType.startsWith('image/') && !contentType.startsWith('video/')) {
        return json({ error: 'Only image or video files are allowed' }, 400)
      }

      const buffer = await file.arrayBuffer()
      if (buffer.byteLength > MAX_MEDIA_BYTES) {
        return json({ error: 'File exceeds the 24 MB upload limit. Please compress or trim the video.' }, 413)
      }

      const mediaId = `m_${Date.now().toString(36)}_${randomHex(4)}`
      await env.SALON_KV.put(`media:${mediaId}`, buffer, {
        metadata: {
          contentType,
          name: file.name || mediaId,
          size: buffer.byteLength,
          uploadedAt: new Date().toISOString(),
        },
      })

      return json(
        {
          id: mediaId,
          url: `/api/media/${mediaId}`,
          contentType,
          size: buffer.byteLength,
        },
        201,
      )
    }

    if (url.pathname.startsWith('/api/media/') && request.method === 'DELETE') {
      const adminAuthed = await isAuthenticated(request, env)
      const braiderSession = await getBraiderSession(request, env)
      if (!adminAuthed && !braiderSession) {
        return json({ error: 'Unauthorized' }, 401)
      }
      const mediaId = url.pathname.slice('/api/media/'.length).replace(/[^a-zA-Z0-9_-]/g, '')
      if (mediaId && env.SALON_KV) {
        await env.SALON_KV.delete(`media:${mediaId}`)
      }
      return json({ deleted: true })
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

    if (url.pathname === '/api/orders' && request.method === 'POST') {
      let body
      try {
        body = await request.json()
      } catch {
        return json({ error: 'Invalid JSON payload' }, 400)
      }
      if (!body.clientName || !body.clientEmail || !Array.isArray(body.items) || body.items.length === 0) {
        return json({ error: 'Missing required order fields' }, 400)
      }
      const order = {
        ...body,
        id: `ord_${Date.now()}_${randomHex(3)}`,
        createdAt: new Date().toISOString(),
        status: 'pending',
      }
      const orders = await getOrders(env)
      const nextOrders = [order, ...orders]
      if (env.SALON_KV) {
        await env.SALON_KV.put(ORDERS_KEY, JSON.stringify(nextOrders))
      }
      return json({ order }, 201)
    }

    if (url.pathname === '/api/braider/login' && request.method === 'POST') {
      let body
      try {
        body = await request.json()
      } catch {
        return json({ error: 'Invalid JSON' }, 400)
      }
      const config = await getAdminConfig(env)
      const candidateHash = await sha256Hex(`${config.salt}:${String(body.pin || '')}`)
      if (candidateHash !== config.braiderPinHash && candidateHash !== config.passHash) {
        return json({ error: 'Invalid stylist PIN' }, 401)
      }
      const braiderId = String(body.braiderId || '')
      const payloadB64 = btoa(
        JSON.stringify({ role: 'braider', braiderId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }),
      )
      const sig = await signValue(config.hmacSecret, payloadB64)
      const cookie = `${BRAIDER_COOKIE}=${encodeURIComponent(`${payloadB64}.${sig}`)}; HttpOnly; Path=/; SameSite=Lax; Secure; Max-Age=${7 * 24 * 60 * 60}`
      return json({ authenticated: true, braiderId }, 200, { 'Set-Cookie': cookie })
    }

    if (url.pathname === '/api/braider/session' && request.method === 'GET') {
      const session = await getBraiderSession(request, env)
      const admin = await isAuthenticated(request, env)
      return json({ authenticated: Boolean(session || admin), braiderId: session?.braiderId || null })
    }

    if (url.pathname === '/api/braider/logout' && request.method === 'POST') {
      return json(
        { authenticated: false },
        200,
        {
          'Set-Cookie': `${BRAIDER_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Secure; Max-Age=0`,
        },
      )
    }

    if (url.pathname === '/api/braider/portfolio' && (request.method === 'POST' || request.method === 'DELETE')) {
      const session = await getBraiderSession(request, env)
      const admin = await isAuthenticated(request, env)
      if (!session && !admin) {
        return json({ error: 'Unauthorized' }, 401)
      }
      let body
      try {
        body = await request.json()
      } catch {
        return json({ error: 'Invalid JSON' }, 400)
      }
      const state = await getSalonState(env)
      if (!state || !Array.isArray(state.braiders)) {
        return json({ error: 'Salon state not initialized yet. Save once in Admin first.' }, 404)
      }
      const targetId = body.braiderId || session?.braiderId
      let nextBraiders = state.braiders
      if (request.method === 'POST') {
        const photo = body.photo
        if (!photo || !photo.url) return json({ error: 'Missing photo' }, 400)
        nextBraiders = state.braiders.map((b) =>
          b.id === targetId
            ? { ...b, portfolio: [photo, ...(Array.isArray(b.portfolio) ? b.portfolio : [])] }
            : b,
        )
      } else {
        nextBraiders = state.braiders.map((b) =>
          b.id === targetId
            ? {
                ...b,
                portfolio: (Array.isArray(b.portfolio) ? b.portfolio : []).filter(
                  (p) => p.id !== body.photoId,
                ),
              }
            : b,
        )
      }
      const nextState = { ...state, braiders: nextBraiders }
      if (env.SALON_KV) {
        await env.SALON_KV.put(STATE_KEY, JSON.stringify(nextState))
      }
      return json({ state: nextState })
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
        const [state, bookings, orders] = await Promise.all([
          getSalonState(env),
          getBookings(env),
          getOrders(env),
        ])
        return json({ state, bookings, orders })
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

      if (url.pathname === '/api/admin/orders' && request.method === 'PATCH') {
        let body
        try {
          body = await request.json()
        } catch {
          return json({ error: 'Invalid JSON' }, 400)
        }
        const orders = await getOrders(env)
        let nextOrders = orders
        if (body.delete) {
          nextOrders = orders.filter((o) => o.id !== body.orderId)
        } else if (body.status) {
          nextOrders = orders.map((o) =>
            o.id === body.orderId ? { ...o, status: body.status } : o,
          )
        }
        if (env.SALON_KV) {
          await env.SALON_KV.put(ORDERS_KEY, JSON.stringify(nextOrders))
        }
        return json({ orders: nextOrders })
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

      if (url.pathname === '/api/admin/braider-pin' && request.method === 'POST') {
        let body
        try {
          body = await request.json()
        } catch {
          return json({ error: 'Invalid JSON' }, 400)
        }
        if (!body.newPin || String(body.newPin).length < 4) {
          return json({ error: 'Stylist PIN must be at least 4 characters' }, 400)
        }
        const config = await getAdminConfig(env)
        const updatedConfig = {
          ...config,
          braiderPinHash: await sha256Hex(`${config.salt}:${String(body.newPin)}`),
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
