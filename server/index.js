import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { neon } from '@neondatabase/serverless'
import { AuthClient } from '@supabase/auth-js'
import { defaultSiteContent } from '../src/data/siteContent.js'
import {
  getSupabaseAuthConfigurationError,
  normalizeSupabaseProjectUrl,
} from '../src/supabaseConfig.js'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const publicRoot = resolve(root, 'dist')

try {
  process.loadEnvFile(resolve(root, '.env.local'))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

function isConfigured(value) {
  return Boolean(value && !/(YOUR_|PLACEHOLDER|CHANGE_ME)/i.test(value))
}

const databaseUrl = process.env.DATABASE_URL?.trim()
const database = isConfigured(databaseUrl) ? neon(databaseUrl) : null
const scryptAsync = promisify(scrypt)
const supabaseUrl = normalizeSupabaseProjectUrl(process.env.VITE_SUPABASE_URL)
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim()
const auth = !getSupabaseAuthConfigurationError(supabaseUrl, supabaseAnonKey)
  ? new AuthClient({
      url: `${supabaseUrl}/auth/v1`,
      headers: { apikey: supabaseAnonKey },
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    })
  : null

const mimeTypes = {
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
}
const bookingRequestLimits = new Map()
const inquiryRequestLimits = new Map()
const accountRequestLimits = new Map()
const maxBodyBytes = 16 * 1024
const rateLimitWindowMs = 15 * 60 * 1000
const rateLimitMaxRequests = 5
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000
const allowedServices = new Set([
  'Car rental',
  'Airport transfer',
  'Chauffeur service',
  'Corporate travel',
  'Events & group travel',
  'Logistics solutions',
])

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

class DatabaseUnavailableError extends ApiError {
  constructor(cause) {
    super(503, 'The Neon database is temporarily unreachable. Please try again shortly.')
    this.cause = cause
  }
}

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  })
  response.end(JSON.stringify(body))
}

async function readJson(request) {
  const chunks = []
  let bytes = 0

  for await (const chunk of request) {
    bytes += chunk.length
    if (bytes > maxBodyBytes) throw new ApiError(413, 'Request body is too large.')
    chunks.push(chunk)
  }

  let body
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ApiError(400, 'Request body must be a valid JSON object.')
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.')
  }
  return body
}

function requiredText(value, field, maxLength) {
  if (typeof value !== 'string') throw new ApiError(400, `${field} is required.`)
  const normalized = value.trim()
  if (!normalized || normalized.length > maxLength) {
    throw new ApiError(400, `${field} must be between 1 and ${maxLength} characters.`)
  }
  return normalized
}

function validDate(value, field) {
  const parsed = typeof value === 'string' ? new Date(`${value}T00:00:00.000Z`) : null
  if (
    typeof value !== 'string'
    || !/^\d{4}-\d{2}-\d{2}$/.test(value)
    || Number.isNaN(parsed.getTime())
    || parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new ApiError(400, `${field} must be a valid date in YYYY-MM-DD format.`)
  }
  return value
}

function validTime(value, field) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new ApiError(400, `${field} must be a valid time in HH:MM format.`)
  }
  return value
}

function vehicleFields(body, activeDefault) {
  const name = requiredText(body.name, 'Vehicle name', 100)
  const category = requiredText(body.category, 'Category', 60)
  const group = requiredText(body.group, 'Vehicle group', 20)
  const description = requiredText(body.description, 'Description', 500)
  const image = requiredText(body.image ?? body.picture, 'Picture path or URL', 2048)
  const alt = requiredText(body.alt, 'Image description', 200)
  const transmission = requiredText(body.transmission, 'Transmission', 40)
  const dailyRate = Number(body.rate ?? body.price)
  const maxPassengers = Number(body.capacity)
  const maxBags = Number(body.maxBags)
  const availability = requiredText(body.availability, 'Availability', 20)
  const active = body.active === undefined ? activeDefault : body.active

  if (!['executive', 'suv', 'van'].includes(group)) {
    throw new ApiError(400, 'Choose a valid vehicle group.')
  }
  const imagePath = /^\/images\/[a-zA-Z0-9._-]+$/.test(image)
  let validImageUrl = false
  try {
    const url = new URL(image)
    validImageUrl = url.protocol === 'https:' && !url.username && !url.password
  } catch {
    validImageUrl = false
  }
  if (!imagePath && !validImageUrl) {
    throw new ApiError(400, 'Use an HTTPS image URL or a path under /images/.')
  }
  if (!Number.isFinite(dailyRate) || dailyRate <= 0 || dailyRate > 100_000) {
    throw new ApiError(400, 'Daily rate must be a positive amount.')
  }
  if (!Number.isInteger(maxPassengers) || maxPassengers < 1 || maxPassengers > 12) {
    throw new ApiError(400, 'Passenger capacity must be between 1 and 12.')
  }
  if (!Number.isInteger(maxBags) || maxBags < 0 || maxBags > 20) {
    throw new ApiError(400, 'Bag capacity must be between 0 and 20.')
  }
  if (!['Available', 'Reserved', 'Maintenance'].includes(availability)) {
    throw new ApiError(400, 'Choose a valid availability status.')
  }
  if (typeof active !== 'boolean') {
    throw new ApiError(400, 'Choose whether this vehicle is visible on the public website.')
  }

  return {
    name,
    category,
    group,
    description,
    image,
    alt,
    transmission,
    dailyRate,
    maxPassengers,
    maxBags,
    availability,
    active,
  }
}

function validateSiteContent(value, template = defaultSiteContent, path = []) {
  if (typeof template === 'string') {
    const maxLength = ['image', 'shadowImage', 'logo', 'favicon'].includes(path.at(-1))
      ? 2048
      : 2000
    if (typeof value !== 'string' || value.length > maxLength) {
      throw new ApiError(400, `Website content field ${path.join('.')} must be text no longer than ${maxLength} characters.`)
    }

    const text = value.trim()
    if (path.at(-1) === 'email' && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      throw new ApiError(400, `Website content field ${path.join('.')} must be a valid email address.`)
    }
    if (path.at(-1) === 'phone' && text && !/^[+()\d.\-\s]{5,30}$/.test(text)) {
      throw new ApiError(400, `Website content field ${path.join('.')} must be a valid phone number.`)
    }
    if (['image', 'shadowImage', 'logo', 'favicon'].includes(path.at(-1)) && text) {
      const localImage = /^\/images\/[a-zA-Z0-9._-]+$/.test(text) || text === '/favicon.svg'
      let remoteImage = false
      try {
        const url = new URL(text)
        remoteImage = url.protocol === 'https:' && !url.username && !url.password
      } catch {
        remoteImage = false
      }
      if (!localImage && !remoteImage) {
        throw new ApiError(400, `Website content field ${path.join('.')} must use an HTTPS URL or a local image path.`)
      }
    }
    return text
  }

  if (Array.isArray(template)) {
    if (!Array.isArray(value) || value.length !== template.length) {
      throw new ApiError(400, `Website content list ${path.join('.')} must contain ${template.length} items.`)
    }
    return value.map((item, index) => validateSiteContent(item, template[index], [...path, String(index)]))
  }

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, `Website content section ${path.join('.')} is invalid.`)
  }
  const expectedKeys = Object.keys(template)
  const actualKeys = Object.keys(value)
  if (actualKeys.length !== expectedKeys.length || expectedKeys.some((key) => !Object.hasOwn(value, key))) {
    throw new ApiError(400, `Website content section ${path.join('.')} does not match the supported fields.`)
  }

  return Object.fromEntries(expectedKeys.map((key) => [
    key,
    validateSiteContent(value[key], template[key], [...path, key]),
  ]))
}

async function getSiteContent(databaseClient) {
  requireDatabase(databaseClient)
  const rows = await databaseClient`
    SELECT content FROM site_content WHERE id = 'main' LIMIT 1
  `
  if (rows.length === 0) return defaultSiteContent

  let content = rows[0].content
  if (typeof content === 'string') {
    try {
      content = JSON.parse(content)
    } catch {
      throw new ApiError(500, 'Stored website content is invalid JSON.')
    }
  }
  return validateSiteContent(content)
}

function validOffset(value, field) {
  if (typeof value !== 'number' || !Number.isInteger(value) || Math.abs(value) > 14 * 60) {
    throw new ApiError(400, `${field} must be a valid time-zone offset.`)
  }
  return value
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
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

function sessionCookie(token, maxAgeSeconds = Math.floor(sessionLifetimeMs / 1000)) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `burda_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`
}

function publicCustomer(row) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
  }
}

function normalizePhone(value) {
  const phone = requiredText(value, 'Phone number', 40).replace(/[\s().-]/g, '')
  const international = phone.startsWith('00') ? `+${phone.slice(2)}` : phone
  if (!/^\+[1-9]\d{7,14}$/.test(international)) {
    throw new ApiError(400, 'Enter a valid phone number with its country code.')
  }
  return international
}

async function getCustomerSession(request, databaseClient) {
  requireDatabase(databaseClient)
  const token = parseCookies(request.headers.cookie).burda_session
  if (!token) throw new ApiError(401, 'Please sign in to continue.')

  const rows = await databaseClient`
    SELECT customer_accounts.id, first_name, last_name, email, phone
    FROM customer_sessions
    JOIN customer_accounts ON customer_accounts.id = customer_sessions.customer_id
    WHERE customer_sessions.token_hash = ${hashToken(token)}
      AND customer_sessions.expires_at > now()
    LIMIT 1
  `
  if (rows.length === 0) {
    await databaseClient`DELETE FROM customer_sessions WHERE token_hash = ${hashToken(token)}`
    throw new ApiError(401, 'Your session has expired. Please sign in again.')
  }
  return rows[0]
}

function takePublicRateLimit(request, limits) {
  const now = Date.now()
  const key = request.socket.remoteAddress || 'unknown'
  const previous = limits.get(key)
  const current = previous && now - previous.start < rateLimitWindowMs
    ? previous
    : { start: now, count: 0 }

  if (current.count >= rateLimitMaxRequests) {
    throw new ApiError(429, 'Too many booking requests. Please try again later.')
  }

  current.count += 1
  limits.set(key, current)
  if (limits.size > 5000) {
    for (const [address, limit] of limits) {
      if (now - limit.start >= rateLimitWindowMs) limits.delete(address)
    }
  }
}

async function requireAdmin(request, authClient) {
  if (!authClient) {
    throw new ApiError(503, 'Admin authentication is not configured on the server.')
  }

  const authorization = request.headers.authorization || ''
  const token = authorization.match(/^Bearer ([^\s]+)$/)?.[1]
  if (!token) throw new ApiError(401, 'Please sign in to continue.')

  const { data, error } = await authClient.getUser(token)
  if (error) throw new ApiError(401, 'Your session is invalid or has expired.')
  if (data.user?.app_metadata?.role !== 'admin') {
    throw new ApiError(403, 'Administrator access is required.')
  }
}

function requireDatabase(databaseClient) {
  if (!databaseClient) {
    throw new ApiError(503, 'The Neon database is not configured on the server.')
  }
}

function getDatabaseNetworkErrorCode(error) {
  return error?.sourceError?.cause?.code
    || error?.sourceError?.code
    || error?.cause?.code
    || error?.code
}

function isTransientDatabaseNetworkError(error) {
  return ['ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT'].includes(
    getDatabaseNetworkErrorCode(error),
  )
}

function withTransientReadRetry(databaseClient) {
  if (!databaseClient) return null

  return async (strings, ...values) => {
    const isReadQuery = /^\s*SELECT\b/i.test(strings[0])
    if (!isReadQuery) return databaseClient(strings, ...values)

    try {
      return await databaseClient(strings, ...values)
    } catch (error) {
      if (!isTransientDatabaseNetworkError(error)) throw error
      await new Promise((resolve) => setTimeout(resolve, 100))
      try {
        return await databaseClient(strings, ...values)
      } catch (retryError) {
        if (!isTransientDatabaseNetworkError(retryError)) throw retryError
        throw new DatabaseUnavailableError(retryError)
      }
    }
  }
}

function vehicleFromRow(row) {
  const dailyRate = Number(row.daily_rate)
  const displayedRate = Number.isInteger(dailyRate) ? dailyRate.toFixed(0) : dailyRate.toFixed(2)
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    group: row.group_name,
    description: row.description,
    image: row.image,
    alt: row.alt,
    maxPassengers: row.max_passengers,
    maxBags: row.max_bags,
    transmission: row.transmission,
    dailyRate,
    rate: `$${displayedRate} / day`,
    details: `${row.max_passengers} passengers  /  ${row.max_bags} bags  /  ${row.transmission}`,
    availability: row.availability,
    active: row.active,
  }
}

function bookingFromRow(row) {
  const formatDate = (date) => new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`))
  const pickupDate = formatDate(row.pickup_date)
  const returnDate = formatDate(row.return_date)

  return {
    id: row.id,
    customer: row.customer_name,
    email: row.email,
    vehicle: row.vehicle_name,
    route: `${row.pickup_location} · ${row.return_location}`,
    detailRoute: row.pickup_location,
    dates: `${pickupDate}–${returnDate}`,
    detailDates: `${pickupDate}, ${row.pickup_time.slice(0, 5)} → ${returnDate}, ${row.return_time.slice(0, 5)}`,
    duration: `${row.duration_days} ${row.duration_days === 1 ? 'day' : 'days'}`,
    total: `$${Number(row.total).toFixed(2)}`,
    dailyRate: `$${Number(row.daily_rate).toFixed(2)}`,
    status: row.status,
  }
}

async function getVehicles(databaseClient, { includeInactive = false } = {}) {
  requireDatabase(databaseClient)
  const rows = includeInactive
    ? await databaseClient`
        SELECT id, name, category, group_name, description, image, alt,
               max_passengers, max_bags, transmission, daily_rate, availability, active
        FROM vehicles
        ORDER BY sort_order, name
      `
    : await databaseClient`
        SELECT id, name, category, group_name, description, image, alt,
               max_passengers, max_bags, transmission, daily_rate, availability, active
        FROM vehicles
        WHERE active = true
        ORDER BY sort_order, name
      `
  return rows.map(vehicleFromRow)
}

async function getBookings(databaseClient) {
  requireDatabase(databaseClient)
  const rows = await databaseClient`
    SELECT id, customer_name, email, vehicle_name, pickup_location, return_location,
           pickup_date::text, pickup_time::text, return_date::text, return_time::text,
           duration_days, daily_rate, total, status
    FROM bookings
    ORDER BY created_at DESC
    LIMIT 200
  `
  return rows.map(bookingFromRow)
}

async function getCustomers(databaseClient) {
  requireDatabase(databaseClient)
  return databaseClient`
    SELECT id, first_name, last_name, email, phone, created_at::text
    FROM customer_accounts
    ORDER BY created_at DESC
    LIMIT 200
  `
}

async function getInquiries(databaseClient) {
  requireDatabase(databaseClient)
  return databaseClient`
    SELECT id::text, name, email, phone, inquiry_type, message, status, created_at::text
    FROM contact_inquiries
    ORDER BY created_at DESC
    LIMIT 200
  `
}

async function createCustomerAccount(request, response, databaseClient) {
  takePublicRateLimit(request, accountRequestLimits)
  requireDatabase(databaseClient)
  const body = await readJson(request)
  if (body.privacyConsent !== true) {
    throw new ApiError(400, 'Please consent to storing your account details.')
  }

  const firstName = requiredText(body.firstName, 'First name', 80)
  const lastName = requiredText(body.lastName, 'Last name', 80)
  const email = requiredText(body.email, 'Email address', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'Enter a valid email address.')
  }
  const phone = normalizePhone(body.phone)
  const password = typeof body.password === 'string' ? body.password : ''
  if (password.length < 8 || password.length > 128) {
    throw new ApiError(400, 'Password must be between 8 and 128 characters.')
  }

  const existing = await databaseClient`
    SELECT id FROM customer_accounts
    WHERE lower(email) = ${email} OR phone = ${phone}
    LIMIT 1
  `
  if (existing.length > 0) {
    throw new ApiError(409, 'An account with that email or phone number already exists.')
  }

  const id = randomBytes(16).toString('hex')
  const salt = randomBytes(16)
  const passwordHash = await scryptAsync(password, salt, 64, {
    N: 16_384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  })

  let rows
  try {
    rows = await databaseClient`
      INSERT INTO customer_accounts (
        id, first_name, last_name, email, phone, password_hash, password_salt, consented_at
      )
      VALUES (
        ${id}, ${firstName}, ${lastName}, ${email}, ${phone},
        ${Buffer.from(passwordHash).toString('hex')}, ${salt.toString('hex')}, now()
      )
      RETURNING id, first_name, last_name, email, phone
    `
  } catch (error) {
    if (error.code === '23505') {
      throw new ApiError(409, 'An account with that email or phone number already exists.')
    }
    throw error
  }

  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + sessionLifetimeMs).toISOString()
  await databaseClient`
    INSERT INTO customer_sessions (token_hash, customer_id, expires_at)
    VALUES (${hashToken(token)}, ${id}, ${expiresAt})
  `
  sendJson(response, 201, { user: publicCustomer(rows[0]) }, {
    'Set-Cookie': sessionCookie(token),
  })
}

async function loginCustomer(request, response, databaseClient) {
  takePublicRateLimit(request, accountRequestLimits)
  requireDatabase(databaseClient)
  const body = await readJson(request)
  const phone = normalizePhone(body.phone)
  const password = typeof body.password === 'string' ? body.password : ''
  if (password.length > 128) throw new ApiError(401, 'Invalid phone number or password.')

  const rows = await databaseClient`
    SELECT id, first_name, last_name, email, phone, password_hash, password_salt
    FROM customer_accounts
    WHERE phone = ${phone}
    LIMIT 1
  `
  const customer = rows[0]
  const salt = customer ? Buffer.from(customer.password_salt, 'hex') : Buffer.alloc(16)
  const candidateHash = await scryptAsync(password, salt, 64, {
    N: 16_384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  })
  const expectedHash = customer ? Buffer.from(customer.password_hash, 'hex') : Buffer.alloc(64)
  if (!timingSafeEqual(expectedHash, Buffer.from(candidateHash)) || !customer) {
    throw new ApiError(401, 'Invalid phone number or password.')
  }

  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + sessionLifetimeMs).toISOString()
  await databaseClient`
    INSERT INTO customer_sessions (token_hash, customer_id, expires_at)
    VALUES (${hashToken(token)}, ${customer.id}, ${expiresAt})
  `
  sendJson(response, 200, { user: publicCustomer(customer) }, {
    'Set-Cookie': sessionCookie(token),
  })
}

async function createBooking(request, response, databaseClient) {
  takePublicRateLimit(request, bookingRequestLimits)
  requireDatabase(databaseClient)
  const customer = await getCustomerSession(request, databaseClient)
  const body = await readJson(request)
  if (body.privacyConsent !== true) throw new ApiError(400, 'Please confirm the privacy notice to continue.')
  const vehicleName = requiredText(body.vehicle, 'Vehicle', 120)
  const pickupLocation = requiredText(body.pickupLocation, 'Pickup location', 200)
  const returnLocation = requiredText(body.returnLocation, 'Return location', 200)
  const pickupDate = validDate(body.pickupDate, 'Pickup date')
  const pickupTime = validTime(body.pickupTime, 'Pickup time')
  const returnDate = validDate(body.returnDate, 'Return date')
  const returnTime = validTime(body.returnTime, 'Return time')
  const pickupOffset = validOffset(body.pickupOffsetMinutes, 'Pickup time zone')
  const returnOffset = validOffset(body.returnOffsetMinutes, 'Return time zone')
  const pickup = Date.parse(`${pickupDate}T${pickupTime}:00Z`) + pickupOffset * 60_000
  const dropoff = Date.parse(`${returnDate}T${returnTime}:00Z`) + returnOffset * 60_000
  if (dropoff <= pickup) throw new ApiError(400, 'Return must be after pickup.')

  const passengersText = requiredText(body.passengers, 'Passenger count', 30)
  const passengers = Number.parseInt(passengersText, 10)
  if (!Number.isInteger(passengers) || passengers < 1 || passengers > 12) {
    throw new ApiError(400, 'Passenger count must be between 1 and 12.')
  }
  const bookingFor = requiredText(body.bookingFor || 'Myself', 'Booking for', 40)
  if (!['Myself', 'Someone else', 'A business'].includes(bookingFor)) {
    throw new ApiError(400, 'Choose a valid booking type.')
  }
  const companyName = typeof body.companyName === 'string'
    ? body.companyName.trim().slice(0, 120)
    : ''
  const serviceType = requiredText(body.serviceType, 'Service type', 80)
  if (!allowedServices.has(serviceType)) throw new ApiError(400, 'Choose a valid service type.')
  const specialRequests = typeof body.specialRequests === 'string'
    ? body.specialRequests.trim().slice(0, 1000)
    : ''
  const durationDays = Math.ceil((dropoff - pickup) / 86_400_000)

  const rows = await databaseClient`
    INSERT INTO bookings (
      customer_id, customer_name, email, phone, booking_for, company_name, service_type, passengers,
      vehicle_id, vehicle_name, pickup_location, return_location,
      pickup_date, pickup_time, return_date, return_time,
      duration_days, daily_rate, total, special_requests,
      consented_at
    )
    SELECT ${customer.id}, ${`${customer.first_name} ${customer.last_name}`},
           ${customer.email}, ${customer.phone}, ${bookingFor}, ${companyName},
           ${serviceType}, ${passengers}, v.id, v.name,
           ${pickupLocation}, ${returnLocation}, ${pickupDate}, ${pickupTime},
           ${returnDate}, ${returnTime}, ${durationDays}, v.daily_rate,
           v.daily_rate * ${durationDays}, ${specialRequests}, now()
    FROM vehicles AS v
    WHERE v.name = ${vehicleName} AND v.active = true
      AND v.max_passengers >= ${passengers}
      AND v.availability = 'Available'
    RETURNING id, status
  `

  if (rows.length === 0) {
    throw new ApiError(400, 'The selected vehicle is unavailable or cannot fit this passenger count.')
  }
  sendJson(response, 201, { booking: { id: rows[0].id, status: rows[0].status } })
}

async function createContactInquiry(request, response, databaseClient) {
  takePublicRateLimit(request, inquiryRequestLimits)
  requireDatabase(databaseClient)
  const body = await readJson(request)
  if (body.privacyConsent !== true) throw new ApiError(400, 'Please confirm the privacy notice to continue.')
  const name = requiredText(body.name, 'Full name', 120)
  const email = requiredText(body.email, 'Email address', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'Enter a valid email address.')
  }
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : ''
  const inquiryType = requiredText(body.inquiryType, 'Inquiry type', 80)
  const message = requiredText(body.message, 'Message', 4000)

  const rows = await databaseClient`
    INSERT INTO contact_inquiries (name, email, phone, inquiry_type, message, consented_at)
    VALUES (${name}, ${email}, ${phone}, ${inquiryType}, ${message}, now())
    RETURNING id
  `
  sendJson(response, 201, { inquiry: { id: rows[0].id } })
}

async function handleApi(request, response, pathname, databaseClient, authClient) {
  if (request.method === 'GET' && pathname === '/api/health') {
    return sendJson(response, 200, { databaseConfigured: Boolean(databaseClient) })
  }
  if (request.method === 'GET' && pathname === '/api/site-content') {
    return sendJson(response, 200, { content: await getSiteContent(databaseClient) })
  }
  if (request.method === 'POST' && pathname === '/api/auth/register') {
    return createCustomerAccount(request, response, databaseClient)
  }
  if (request.method === 'POST' && pathname === '/api/auth/login') {
    return loginCustomer(request, response, databaseClient)
  }
  if (request.method === 'GET' && pathname === '/api/auth/me') {
    const customer = await getCustomerSession(request, databaseClient)
    return sendJson(response, 200, { user: publicCustomer(customer) })
  }
  if (request.method === 'POST' && pathname === '/api/auth/logout') {
    const token = parseCookies(request.headers.cookie).burda_session
    if (token && databaseClient) {
      await databaseClient`DELETE FROM customer_sessions WHERE token_hash = ${hashToken(token)}`
    }
    return sendJson(response, 200, { success: true }, {
      'Set-Cookie': sessionCookie('', 0),
    })
  }
  if (request.method === 'GET' && pathname === '/api/vehicles') {
    return sendJson(response, 200, { vehicles: await getVehicles(databaseClient) })
  }
  if (request.method === 'POST' && pathname === '/api/bookings') {
    return createBooking(request, response, databaseClient)
  }
  const customerBookingMatch = pathname.match(/^\/api\/bookings\/(BRD-\d+)$/)
  if (request.method === 'GET' && customerBookingMatch) {
    const customer = await getCustomerSession(request, databaseClient)
    const rows = await databaseClient`
      SELECT id, customer_name, email, phone, booking_for, company_name, service_type,
             passengers, vehicle_name, pickup_location, return_location,
             pickup_date::text, pickup_time::text, return_date::text, return_time::text,
             special_requests, status
      FROM bookings
      WHERE id = ${customerBookingMatch[1]} AND customer_id = ${customer.id}
      LIMIT 1
    `
    const row = rows[0]
    if (!row) throw new ApiError(404, 'Booking request not found.')
    return sendJson(response, 200, {
      booking: {
        id: row.id,
        bookingId: row.id,
        fullName: row.customer_name,
        email: row.email,
        phone: row.phone,
        bookingFor: row.booking_for,
        companyName: row.company_name || '',
        serviceType: row.service_type,
        passengers: `${row.passengers} ${row.passengers === 1 ? 'passenger' : 'passengers'}`,
        vehicle: row.vehicle_name,
        pickupLocation: row.pickup_location,
        returnLocation: row.return_location,
        pickupDate: row.pickup_date,
        pickupTime: row.pickup_time.slice(0, 5),
        returnDate: row.return_date,
        returnTime: row.return_time.slice(0, 5),
        specialRequests: row.special_requests,
        status: row.status,
      },
    })
  }
  if (request.method === 'POST' && pathname === '/api/inquiries') {
    return createContactInquiry(request, response, databaseClient)
  }

  if (pathname === '/api/admin/overview' && request.method === 'GET') {
    await requireAdmin(request, authClient)
    const [vehicles, bookings, customers, inquiries] = await Promise.all([
      getVehicles(databaseClient, { includeInactive: true }),
      getBookings(databaseClient),
      getCustomers(databaseClient),
      getInquiries(databaseClient),
    ])
    return sendJson(response, 200, { vehicles, bookings, customers, inquiries })
  }

  if (pathname === '/api/admin/vehicles' && request.method === 'GET') {
    await requireAdmin(request, authClient)
    return sendJson(response, 200, { vehicles: await getVehicles(databaseClient, { includeInactive: true }) })
  }
  if (pathname === '/api/admin/site-content' && request.method === 'GET') {
    await requireAdmin(request, authClient)
    return sendJson(response, 200, { content: await getSiteContent(databaseClient) })
  }
  if (pathname === '/api/admin/site-content' && request.method === 'PUT') {
    await requireAdmin(request, authClient)
    requireDatabase(databaseClient)
    const body = await readJson(request)
    const content = validateSiteContent(body.content)
    const rows = await databaseClient`
      INSERT INTO site_content (id, content, updated_at)
      VALUES ('main', ${JSON.stringify(content)}::jsonb, now())
      ON CONFLICT (id) DO UPDATE
      SET content = EXCLUDED.content, updated_at = now()
      RETURNING content
    `
    let savedContent = rows[0].content
    if (typeof savedContent === 'string') savedContent = JSON.parse(savedContent)
    return sendJson(response, 200, { content: validateSiteContent(savedContent) })
  }
  if (pathname === '/api/admin/bookings' && request.method === 'GET') {
    await requireAdmin(request, authClient)
    return sendJson(response, 200, { bookings: await getBookings(databaseClient) })
  }
  if (pathname === '/api/admin/customers' && request.method === 'GET') {
    await requireAdmin(request, authClient)
    return sendJson(response, 200, { customers: await getCustomers(databaseClient) })
  }
  if (pathname === '/api/admin/inquiries' && request.method === 'GET') {
    await requireAdmin(request, authClient)
    return sendJson(response, 200, { inquiries: await getInquiries(databaseClient) })
  }

  const vehicleMatch = pathname.match(/^\/api\/admin\/vehicles\/([a-z0-9-]+)$/)
  if (pathname === '/api/admin/vehicles' && request.method === 'POST') {
    await requireAdmin(request, authClient)
    requireDatabase(databaseClient)
    const body = await readJson(request)
    const vehicle = vehicleFields(body, true)
    const id = vehicle.name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    if (!id) throw new ApiError(400, 'Vehicle name must contain letters or numbers.')
    const duplicate = await databaseClient`
      SELECT id FROM vehicles WHERE id = ${id} OR lower(name) = lower(${vehicle.name}) LIMIT 1
    `
    if (duplicate.length > 0) throw new ApiError(409, 'A vehicle with this name already exists.')
    const rows = await databaseClient`
      INSERT INTO vehicles (
        id, name, category, group_name, description, image, alt,
        max_passengers, max_bags, transmission, daily_rate, availability,
        active, sort_order, updated_at
      )
      VALUES (
        ${id}, ${vehicle.name}, ${vehicle.category}, ${vehicle.group},
        ${vehicle.description}, ${vehicle.image}, ${vehicle.alt},
        ${vehicle.maxPassengers}, ${vehicle.maxBags}, ${vehicle.transmission},
        ${vehicle.dailyRate}, ${vehicle.availability}, ${vehicle.active},
        (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM vehicles), now()
      )
      RETURNING id, name, category, group_name, description, image, alt,
                max_passengers, max_bags, transmission, daily_rate, availability, active
    `
    return sendJson(response, 201, { vehicle: vehicleFromRow(rows[0]) })
  }
  if (vehicleMatch && request.method === 'PUT') {
    await requireAdmin(request, authClient)
    requireDatabase(databaseClient)
    const body = await readJson(request)
    const vehicle = vehicleFields(body)
    const duplicate = await databaseClient`
      SELECT id FROM vehicles
      WHERE lower(name) = lower(${vehicle.name}) AND id <> ${vehicleMatch[1]}
      LIMIT 1
    `
    if (duplicate.length > 0) throw new ApiError(409, 'A vehicle with this name already exists.')
    const rows = await databaseClient`
      UPDATE vehicles
      SET name = ${vehicle.name}, category = ${vehicle.category},
          group_name = ${vehicle.group}, description = ${vehicle.description},
          image = ${vehicle.image}, alt = ${vehicle.alt},
          max_passengers = ${vehicle.maxPassengers}, max_bags = ${vehicle.maxBags},
          transmission = ${vehicle.transmission}, daily_rate = ${vehicle.dailyRate},
          availability = ${vehicle.availability}, active = ${vehicle.active},
          updated_at = now()
      WHERE id = ${vehicleMatch[1]}
      RETURNING id, name, category, group_name, description, image, alt,
                max_passengers, max_bags, transmission, daily_rate, availability, active
    `
    if (rows.length === 0) throw new ApiError(404, 'Vehicle not found.')
    return sendJson(response, 200, { vehicle: vehicleFromRow(rows[0]) })
  }

  const bookingMatch = pathname.match(/^\/api\/admin\/bookings\/(BRD-\d+)$/)
  if (bookingMatch && request.method === 'PATCH') {
    await requireAdmin(request, authClient)
    requireDatabase(databaseClient)
    const body = await readJson(request)
    const status = requiredText(body.status, 'Status', 30)
    if (!['Pending review', 'Confirmed', 'Completed', 'Cancelled'].includes(status)) {
      throw new ApiError(400, 'Choose a valid booking status.')
    }
    const rows = await databaseClient`
      UPDATE bookings SET status = ${status}
      WHERE id = ${bookingMatch[1]}
      RETURNING id
    `
    if (rows.length === 0) throw new ApiError(404, 'Booking not found.')
    return sendJson(response, 200, { id: rows[0].id, status })
  }

  const inquiryMatch = pathname.match(/^\/api\/admin\/inquiries\/(\d+)$/)
  if (inquiryMatch && request.method === 'PATCH') {
    await requireAdmin(request, authClient)
    requireDatabase(databaseClient)
    const body = await readJson(request)
    const status = requiredText(body.status, 'Status', 30)
    if (!['New', 'Responded'].includes(status)) {
      throw new ApiError(400, 'Choose a valid inquiry status.')
    }
    const rows = await databaseClient`
      UPDATE contact_inquiries SET status = ${status}
      WHERE id = ${inquiryMatch[1]}
      RETURNING id::text
    `
    if (rows.length === 0) throw new ApiError(404, 'Inquiry not found.')
    return sendJson(response, 200, { id: rows[0].id, status })
  }

  throw new ApiError(404, 'API endpoint not found.')
}

async function serveFile(response, pathname) {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'
  const requestedPath = normalizedPath === '/' || normalizedPath === '/admin' || normalizedPath === '/admin/login'
    ? '/index.html'
    : decodeURIComponent(normalizedPath)
  const filePath = resolve(publicRoot, `.${requestedPath}`)
  if (filePath !== publicRoot && !filePath.startsWith(`${publicRoot}${sep}`)) {
    throw new ApiError(403, 'Forbidden.')
  }

  try {
    if (!(await stat(filePath)).isFile()) throw new ApiError(404, 'Not found.')
    const content = await readFile(filePath)
    response.writeHead(200, {
      'Cache-Control': filePath.endsWith('.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
      'Content-Type': mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    })
    response.end(content)
  } catch (error) {
    if (error.status) throw error
    if (error.code === 'ENOENT') throw new ApiError(404, 'Not found.')
    throw error
  }
}

export function createApiServer({
  serveDist = true,
  databaseClient = database,
  authClient = auth,
} = {}) {
  const resilientDatabaseClient = withTransientReadRetry(databaseClient)
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost')
      if (url.pathname.startsWith('/api/')) {
        await handleApi(request, response, url.pathname, resilientDatabaseClient, authClient)
        return
      }
      if (!serveDist) throw new ApiError(404, 'Not found.')
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        throw new ApiError(405, 'Method not allowed.')
      }
      await serveFile(response, url.pathname)
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 500
      if (status >= 500) console.error('Request failed:', error)
      sendJson(response, status, {
        error: status === 500 ? 'An unexpected server error occurred.' : error.message,
      })
    }
  })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createApiServer()
  const port = Number(process.env.PORT) || 3001
  server.listen(port, () => {
    console.log(`BURDA server listening on http://localhost:${port}`)
  })
}
