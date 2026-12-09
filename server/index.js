import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFile, stat } from 'node:fs/promises'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { vehicles } from '../src/data/vehicles.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDirectory = path.join(root, 'dist')
const scryptAsync = promisify(scrypt)
const sessionLifetime = 7 * 24 * 60 * 60 * 1000
const jsonLimit = 16 * 1024
const allowedServices = new Set([
  'Car rental',
  'Airport transfer',
  'Chauffeur service',
  'Corporate travel',
  'Events & group travel',
  'Logistics solutions',
])

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function normalizePhone(value) {
  const phone = String(value || '').trim().replace(/[\s().-]/g, '')
  const international = phone.startsWith('00') ? `+${phone.slice(2)}` : phone
  if (!/^\+[1-9]\d{7,14}$/.test(international)) {
    throw new HttpError(400, 'Enter a valid phone number with its country code.')
  }
  return international
}

function validateName(value, label) {
  const name = String(value || '').trim()
  if (!name || name.length > 80) throw new HttpError(400, `Enter a valid ${label}.`)
  return name
}

function parseBookingDateTime(date, time, offsetMinutes, label) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new HttpError(400, `Enter a valid ${label} date and time.`)
  }

  const dateAtUtc = new Date(`${date}T00:00:00.000Z`)
  const [hours, minutes] = time.split(':').map(Number)
  if (
    Number.isNaN(dateAtUtc.getTime()) ||
    dateAtUtc.toISOString().slice(0, 10) !== date ||
    hours > 23 ||
    minutes > 59 ||
    !Number.isInteger(offsetMinutes) ||
    Math.abs(offsetMinutes) > 14 * 60
  ) {
    throw new HttpError(400, `Enter a valid ${label} date and time.`)
  }

  return dateAtUtc.getTime() + (hours * 60 + minutes + offsetMinutes) * 60 * 1000
}

function publicUser(user) {
  return {
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    phone: user.phone,
  }
}

function parseCookies(header = '') {
  return Object.fromEntries(
    header.split(';').map((part) => {
      const separator = part.indexOf('=')
      return separator < 0
        ? ['', '']
        : [part.slice(0, separator).trim(), part.slice(separator + 1).trim()]
    }).filter(([key]) => key),
  )
}

function sendJson(response, status, payload, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'DENY',
    ...headers,
  })
  response.end(JSON.stringify(payload))
}

async function readJson(request) {
  if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'Send this request as JSON.')
  }

  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > jsonLimit) throw new HttpError(413, 'The request is too large.')
    chunks.push(chunk)
  }

  let data
  try {
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'The request body must be valid JSON.')
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(400, 'The request body must be a JSON object.')
  }
  return data
}

function cookieHeader(token, secure, maxAge = sessionLifetime / 1000) {
  return [
    `burda_session=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    secure ? 'Secure' : '',
  ].filter(Boolean).join('; ')
}

function createRateLimiter(limit = 10, windowMs = 15 * 60 * 1000) {
  const attempts = new Map()

  return (request) => {
    const now = Date.now()
    const key = request.socket.remoteAddress || 'unknown'
    const current = attempts.get(key)
    if (!current || current.resetAt <= now) {
      attempts.set(key, { count: 1, resetAt: now + windowMs })
      return true
    }

    current.count += 1
    return current.count <= limit
  }
}

function validateBooking(data, user) {
  const vehicle = vehicles.find((item) => item.name === data.vehicle)
  if (!vehicle) throw new HttpError(400, 'Choose a vehicle from the fleet.')

  const pickupLocation = String(data.pickupLocation || '').trim()
  const returnLocation = String(data.returnLocation || '').trim()
  const pickupDate = String(data.pickupDate || '')
  const pickupTime = String(data.pickupTime || '')
  const returnDate = String(data.returnDate || '')
  const returnTime = String(data.returnTime || '')
  const serviceType = String(data.serviceType || 'Car rental')
  const passengerCount = Number.parseInt(String(data.passengers || '1'), 10)
  const specialRequests = String(data.specialRequests || '').trim()
  const bookingFor = String(data.bookingFor || 'Myself')
  const companyName = String(data.companyName || '').trim()
  const customerName = String(data.fullName || `${user.first_name} ${user.last_name}`).trim()

  if (pickupLocation.length < 2 || pickupLocation.length > 160) {
    throw new HttpError(400, 'Enter a valid pickup location.')
  }
  if (returnLocation.length < 2 || returnLocation.length > 160) {
    throw new HttpError(400, 'Enter a valid return location.')
  }
  const pickupInstant = parseBookingDateTime(
    pickupDate,
    pickupTime,
    Number(data.pickupOffsetMinutes),
    'pickup',
  )
  const returnInstant = parseBookingDateTime(
    returnDate,
    returnTime,
    Number(data.returnOffsetMinutes),
    'return',
  )
  if (pickupInstant <= Date.now()) {
    throw new HttpError(400, 'Pickup must be in the future.')
  }
  if (returnInstant <= pickupInstant) {
    throw new HttpError(400, 'Return time must be after pickup time.')
  }
  if (!allowedServices.has(serviceType)) throw new HttpError(400, 'Choose a valid service type.')
  if (!Number.isInteger(passengerCount) || passengerCount < 1 || passengerCount > vehicle.maxPassengers) {
    throw new HttpError(400, `This vehicle accommodates up to ${vehicle.maxPassengers} passengers.`)
  }
  if (specialRequests.length > 1000) throw new HttpError(400, 'Special requests must be 1,000 characters or fewer.')
  if (!['Myself', 'Someone else', 'A business'].includes(bookingFor)) {
    throw new HttpError(400, 'Choose a valid booking type.')
  }
  if (companyName.length > 120 || customerName.length > 160) {
    throw new HttpError(400, 'Some booking details are too long.')
  }

  return {
    vehicle: vehicle.name,
    pickupLocation,
    returnLocation,
    pickupDate,
    pickupTime,
    returnDate,
    returnTime,
    serviceType,
    passengers: `${passengerCount} ${passengerCount === 1 ? 'passenger' : 'passengers'}`,
    specialRequests,
    fullName: customerName,
    email: user.email,
    phone: user.phone,
    bookingFor,
    companyName,
  }
}

function mimeType(filePath) {
  const extension = path.extname(filePath).toLowerCase()
  return {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
  }[extension] || 'application/octet-stream'
}

async function serveStatic(request, response, pathname) {
  let decodedPath
  try {
    decodedPath = decodeURIComponent(pathname)
  } catch {
    throw new HttpError(400, 'The requested path is invalid.')
  }

  const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^[/\\]+/, '')
  const filePath = path.resolve(distDirectory, relativePath)
  if (!filePath.startsWith(`${distDirectory}${path.sep}`)) {
    throw new HttpError(403, 'The requested path is not available.')
  }

  try {
    const fileInfo = await stat(filePath)
    if (!fileInfo.isFile()) throw new HttpError(404, 'Page not found.')
    const content = await readFile(filePath)
    response.writeHead(200, {
      'Content-Type': mimeType(filePath),
      'Cache-Control': filePath.endsWith('.html') ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'X-Frame-Options': 'DENY',
    })
    response.end(request.method === 'HEAD' ? undefined : content)
  } catch (error) {
    if (error.code === 'ENOENT') throw new HttpError(404, 'Page not found.')
    throw error
  }
}

export function createApiServer({ dataDir = path.join(root, 'data'), serveDist = true } = {}) {
  if (dataDir !== ':memory:') mkdirSync(dataDir, { recursive: true })

  const databasePath = dataDir === ':memory:' ? dataDir : path.join(dataDir, 'burda.sqlite')
  const database = new DatabaseSync(databasePath)
  database.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      phone TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      vehicle TEXT NOT NULL,
      pickup_location TEXT NOT NULL,
      return_location TEXT NOT NULL,
      pickup_date TEXT NOT NULL,
      pickup_time TEXT NOT NULL,
      return_date TEXT NOT NULL,
      return_time TEXT NOT NULL,
      service_type TEXT NOT NULL,
      passengers TEXT NOT NULL,
      special_requests TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      booking_for TEXT NOT NULL,
      company_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Received',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS bookings_user ON bookings(user_id, created_at);
  `)

  const rateLimit = createRateLimiter()
  const secureCookies = process.env.NODE_ENV === 'production'
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url || '/', 'http://localhost')
      const { pathname } = url

      if (pathname.startsWith('/api/')) {
        if (request.method === 'GET' && pathname === '/api/health') {
          sendJson(response, 200, { status: 'ok' })
          return
        }

        if (request.method === 'POST' && ['/api/auth/register', '/api/auth/login'].includes(pathname)) {
          if (!rateLimit(request)) throw new HttpError(429, 'Too many attempts. Please wait and try again.')
          const data = await readJson(request)

          if (pathname === '/api/auth/register') {
            const firstName = validateName(data.firstName, 'first name')
            const lastName = validateName(data.lastName, 'last name')
            const email = String(data.email || '').trim().toLowerCase()
            const phone = normalizePhone(data.phone)
            const password = String(data.password || '')
            if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
              throw new HttpError(400, 'Enter a valid email address.')
            }
            if (password.length < 8 || password.length > 128) {
              throw new HttpError(400, 'Password must be between 8 and 128 characters.')
            }
            const existing = database.prepare(
              'SELECT id FROM users WHERE email = ? COLLATE NOCASE OR phone = ?',
            ).get(email, phone)
            if (existing) throw new HttpError(409, 'An account with that email or phone number already exists.')

            const id = randomBytes(16).toString('hex')
            const salt = randomBytes(16)
            const passwordHash = await scryptAsync(password, salt, 64, {
              N: 16384,
              r: 8,
              p: 1,
              maxmem: 64 * 1024 * 1024,
            })
            database.prepare(`
              INSERT INTO users (id, first_name, last_name, email, phone, password_hash, password_salt)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(id, firstName, lastName, email, phone, Buffer.from(passwordHash).toString('hex'), salt.toString('hex'))

            const user = database.prepare('SELECT * FROM users WHERE id = ?').get(id)
            const token = randomBytes(32).toString('base64url')
            const expiresAt = Date.now() + sessionLifetime
            database.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
              .run(hashToken(token), id, expiresAt)
            sendJson(response, 201, { user: publicUser(user) }, {
              'Set-Cookie': cookieHeader(token, secureCookies),
            })
            return
          }

          const phone = normalizePhone(data.phone)
          const password = String(data.password || '')
          const user = database.prepare('SELECT * FROM users WHERE phone = ?').get(phone)
          if (password.length > 128) throw new HttpError(401, 'Invalid phone number or password.')
          const salt = user ? Buffer.from(user.password_salt, 'hex') : Buffer.alloc(16)
          const candidateHash = await scryptAsync(password, salt, 64, {
            N: 16384,
            r: 8,
            p: 1,
            maxmem: 64 * 1024 * 1024,
          })
          const expectedHash = user ? Buffer.from(user.password_hash, 'hex') : Buffer.alloc(64)
          if (!timingSafeEqual(expectedHash, Buffer.from(candidateHash)) || !user) {
            throw new HttpError(401, 'Invalid phone number or password.')
          }

          const token = randomBytes(32).toString('base64url')
          const expiresAt = Date.now() + sessionLifetime
          database.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
            .run(hashToken(token), user.id, expiresAt)
          sendJson(response, 200, { user: publicUser(user) }, {
            'Set-Cookie': cookieHeader(token, secureCookies),
          })
          return
        }

        if (request.method === 'GET' && pathname === '/api/auth/me') {
          const token = parseCookies(request.headers.cookie).burda_session
          if (!token) throw new HttpError(401, 'You are not signed in.')
          const session = database.prepare(`
            SELECT users.* FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ? AND sessions.expires_at > ?
          `).get(hashToken(token), Date.now())
          if (!session) {
            database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
            throw new HttpError(401, 'You are not signed in.')
          }
          sendJson(response, 200, { user: publicUser(session) })
          return
        }

        if (request.method === 'POST' && pathname === '/api/auth/logout') {
          const token = parseCookies(request.headers.cookie).burda_session
          if (token) database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
          sendJson(response, 200, { success: true }, {
            'Set-Cookie': cookieHeader('', secureCookies, 0),
          })
          return
        }

        if (request.method === 'POST' && pathname === '/api/bookings') {
          const token = parseCookies(request.headers.cookie).burda_session
          const session = token && database.prepare(`
            SELECT users.* FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ? AND sessions.expires_at > ?
          `).get(hashToken(token), Date.now())
          if (!session) throw new HttpError(401, 'Please log in before requesting a booking.')

          const booking = validateBooking(await readJson(request), session)
          const id = `BRD-${randomBytes(5).toString('hex').toUpperCase()}`
          database.prepare(`
            INSERT INTO bookings (
              id, user_id, vehicle, pickup_location, return_location, pickup_date, pickup_time,
              return_date, return_time, service_type, passengers, special_requests,
              customer_name, email, phone, booking_for, company_name
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            id,
            session.id,
            booking.vehicle,
            booking.pickupLocation,
            booking.returnLocation,
            booking.pickupDate,
            booking.pickupTime,
            booking.returnDate,
            booking.returnTime,
            booking.serviceType,
            booking.passengers,
            booking.specialRequests,
            booking.fullName,
            booking.email,
            booking.phone,
            booking.bookingFor,
            booking.companyName,
          )
          sendJson(response, 201, {
            booking: {
              id,
              status: 'Received',
              createdAt: new Date().toISOString(),
            },
          })
          return
        }

        const bookingMatch = pathname.match(/^\/api\/bookings\/(BRD-[A-F0-9]{10})$/)
        if (request.method === 'GET' && bookingMatch) {
          const token = parseCookies(request.headers.cookie).burda_session
          const session = token && database.prepare(`
            SELECT users.* FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ? AND sessions.expires_at > ?
          `).get(hashToken(token), Date.now())
          if (!session) throw new HttpError(401, 'Please log in to view this request.')

          const booking = database.prepare(`
            SELECT * FROM bookings WHERE id = ? AND user_id = ?
          `).get(bookingMatch[1], session.id)
          if (!booking) throw new HttpError(404, 'Booking request not found.')
          sendJson(response, 200, {
            booking: {
              id: booking.id,
              vehicle: booking.vehicle,
              pickupLocation: booking.pickup_location,
              returnLocation: booking.return_location,
              pickupDate: booking.pickup_date,
              pickupTime: booking.pickup_time,
              returnDate: booking.return_date,
              returnTime: booking.return_time,
              serviceType: booking.service_type,
              passengers: booking.passengers,
              specialRequests: booking.special_requests,
              fullName: booking.customer_name,
              email: booking.email,
              phone: booking.phone,
              bookingFor: booking.booking_for,
              companyName: booking.company_name,
              status: booking.status,
              createdAt: booking.created_at,
            },
          })
          return
        }

        throw new HttpError(404, 'API endpoint not found.')
      }

      if (serveDist && ['GET', 'HEAD'].includes(request.method)) {
        if (!existsSync(distDirectory)) throw new HttpError(503, 'Build the site before starting the production server.')
        await serveStatic(request, response, pathname)
        return
      }

      throw new HttpError(404, 'Page not found.')
    } catch (error) {
      if (response.headersSent) {
        response.destroy()
        return
      }
      if (!(error instanceof HttpError)) console.error('Request failed:', error)
      sendJson(
        response,
        error instanceof HttpError ? error.status : 500,
        { error: error instanceof HttpError ? error.message : 'The request could not be completed.' },
      )
    }
  })

  server.on('close', () => database.close())
  return server
}

async function startServer() {
  const port = Number(process.env.PORT || 3001)
  const host = process.env.HOST || '127.0.0.1'
  const server = createApiServer({
    dataDir: process.env.BURDA_DATA_DIR || undefined,
  })
  server.listen(port, host, () => {
    console.log(`BURDA site and API listening at http://${host}:${port}`)
    console.log('API base URL: /api')
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer().catch((error) => {
    console.error('Unable to start BURDA:', error)
    process.exitCode = 1
  })
}
