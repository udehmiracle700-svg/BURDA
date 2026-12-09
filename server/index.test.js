import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createApiServer } from './index.js'

let server
let origin

async function startServer() {
  server = createApiServer({ dataDir: ':memory:', serveDist: false })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  origin = `http://127.0.0.1:${server.address().port}`
}

async function post(path, body, cookie) {
  return fetch(`${origin}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  })
}

afterEach(async () => {
  if (!server) return
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
  server = undefined
})

test('registration, phone login, and logout manage a private session', async () => {
  await startServer()

  const invalidBody = await post('/api/auth/register', null)
  assert.equal(invalidBody.status, 400)
  assert.equal((await invalidBody.json()).error, 'The request body must be a JSON object.')

  const registration = await post('/api/auth/register', {
    firstName: 'Taylor',
    lastName: 'Morgan',
    email: 'taylor@example.com',
    phone: '+1 (555) 555-0123',
    password: 'a-secure-test-password',
  })
  assert.equal(registration.status, 201)
  const registrationData = await registration.json()
  assert.equal(registrationData.user.firstName, 'Taylor')
  assert.equal('password' in registrationData.user, false)
  const cookie = registration.headers.get('set-cookie').split(';')[0]
  assert.match(registration.headers.get('set-cookie'), /HttpOnly/)
  assert.match(registration.headers.get('set-cookie'), /SameSite=Lax/)

  const currentUser = await fetch(`${origin}/api/auth/me`, {
    headers: { Cookie: cookie },
  })
  assert.equal(currentUser.status, 200)
  assert.equal((await currentUser.json()).user.phone, '+15555550123')

  const duplicate = await post('/api/auth/register', {
    firstName: 'Taylor',
    lastName: 'Morgan',
    email: 'taylor@example.com',
    phone: '+15555550123',
    password: 'a-secure-test-password',
  })
  assert.equal(duplicate.status, 409)

  const invalidLogin = await post('/api/auth/login', {
    phone: '+15555550123',
    password: 'incorrect-password',
  })
  assert.equal(invalidLogin.status, 401)

  const login = await post('/api/auth/login', {
    phone: '+1 555 555 0123',
    password: 'a-secure-test-password',
  })
  assert.equal(login.status, 200)

  const logout = await post('/api/auth/logout', {}, cookie)
  assert.equal(logout.status, 200)
  const afterLogout = await fetch(`${origin}/api/auth/me`, {
    headers: { Cookie: cookie },
  })
  assert.equal(afterLogout.status, 401)
})

test('booking requests require a session and are persisted for that account', async () => {
  await startServer()
  const registration = await post('/api/auth/register', {
    firstName: 'Jordan',
    lastName: 'Lee',
    email: 'jordan@example.com',
    phone: '+15555550124',
    password: 'another-secure-password',
  })
  const cookie = registration.headers.get('set-cookie').split(';')[0]
  const pickupDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const returnDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const details = {
    vehicle: 'Executive sedan',
    pickupLocation: 'Airport',
    returnLocation: 'City centre',
    pickupDate,
    pickupTime: '10:00',
    returnDate,
    returnTime: '11:00',
    pickupOffsetMinutes: 0,
    returnOffsetMinutes: 0,
    serviceType: 'Car rental',
    passengers: '2 passengers',
    fullName: 'Jordan Lee',
    bookingFor: 'Myself',
  }

  const unauthenticated = await post('/api/bookings', details)
  assert.equal(unauthenticated.status, 401)

  const response = await post('/api/bookings', details, cookie)
  assert.equal(response.status, 201)
  const saved = (await response.json()).booking
  assert.match(saved.id, /^BRD-[A-F0-9]{10}$/)

  const fetched = await fetch(`${origin}/api/bookings/${saved.id}`, {
    headers: { Cookie: cookie },
  })
  assert.equal(fetched.status, 200)
  const booking = (await fetched.json()).booking
  assert.equal(booking.vehicle, 'Executive sedan')
  assert.equal(booking.email, 'jordan@example.com')
  assert.equal(booking.status, 'Received')

  const invalidDate = await post('/api/bookings', {
    ...details,
    pickupDate: '2025-02-30',
  }, cookie)
  assert.equal(invalidDate.status, 400)
})
