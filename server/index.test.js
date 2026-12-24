import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createApiServer } from './index.js'
import { defaultSiteContent } from '../src/data/siteContent.js'

let server
let origin

function createFakeDatabase() {
  const customers = new Map()
  const sessions = new Map()
  const bookings = new Map()
  const statements = []

  async function database(strings, ...values) {
    const sql = strings.join(' ? ').replace(/\s+/g, ' ').trim().toLowerCase()
    statements.push({ sql, values })

    if (sql.includes('select id from customer_accounts')) {
      return [...customers.values()]
        .filter((customer) => customer.email === values[0] || customer.phone === values[1])
        .map((customer) => ({ id: customer.id }))
    }

    if (sql.includes('from customer_accounts') && sql.includes('order by created_at desc')) {
      return [...customers.values()]
        .sort((left, right) => right.created_at.localeCompare(left.created_at))
        .slice(0, 200)
        .map(({ id, first_name, last_name, email, phone, created_at }) => ({
          id,
          first_name,
          last_name,
          email,
          phone,
          created_at,
        }))
    }

    if (sql.includes('insert into customer_accounts')) {
      const customer = {
        id: values[0],
        first_name: values[1],
        last_name: values[2],
        email: values[3],
        phone: values[4],
        password_hash: values[5],
        password_salt: values[6],
      }
      customers.set(customer.id, customer)
      return [{
        id: customer.id,
        first_name: customer.first_name,
        last_name: customer.last_name,
        email: customer.email,
        phone: customer.phone,
      }]
    }

    if (sql.includes('select id, first_name, last_name, email, phone, password_hash, password_salt')) {
      return [...customers.values()]
        .filter((customer) => customer.phone === values[0])
    }

    if (sql.includes('insert into customer_sessions')) {
      sessions.set(values[0], { customerId: values[1], expiresAt: values[2] })
      return []
    }

    if (sql.includes('from customer_sessions') && sql.includes('join customer_accounts')) {
      const session = sessions.get(values[0])
      const customer = session && customers.get(session.customerId)
      return customer && Date.parse(session.expiresAt) > Date.now()
        ? [{
            id: customer.id,
            first_name: customer.first_name,
            last_name: customer.last_name,
            email: customer.email,
            phone: customer.phone,
          }]
        : []
    }

    if (sql.includes('delete from customer_sessions')) {
      sessions.delete(values[0])
      return []
    }

    if (sql.includes('insert into bookings')) {
      const id = 'BRD-1043'
      bookings.set(id, {
        id,
        customer_id: values[0],
        customer_name: values[1],
        email: values[2],
        phone: values[3],
        booking_for: values[4],
        company_name: values[5],
        service_type: values[6],
        passengers: values[7],
        pickup_location: values[8],
        return_location: values[9],
        pickup_date: values[10],
        pickup_time: `${values[11]}:00`,
        return_date: values[12],
        return_time: `${values[13]}:00`,
        duration_days: values[14],
        special_requests: values[16],
        vehicle_name: values[17],
        status: 'Pending review',
      })
      assert.equal(values[17], 'Executive sedan')
      return [{ id, status: 'Pending review' }]
    }

    if (sql.includes('from bookings') && sql.includes('where id =')) {
      const booking = bookings.get(values[0])
      return booking && booking.customer_id === values[1] ? [booking] : []
    }

    throw new Error(`Unexpected database query in test: ${sql}`)
  }

  return { database, customers, sessions, bookings, statements }
}

function createVehicleDatabase(initialVehicles) {
  const vehicles = new Map(initialVehicles.map((vehicle) => [vehicle.id, { ...vehicle }]))

  async function database(strings, ...values) {
    const sql = strings.join(' ? ').replace(/\s+/g, ' ').trim().toLowerCase()

    if (sql.startsWith('select id, name, category, group_name, description, image, alt,')) {
      return [...vehicles.values()]
        .filter((vehicle) => !sql.includes('where active = true') || vehicle.active)
        .sort((left, right) => left.sort_order - right.sort_order)
        .map((vehicle) => ({ ...vehicle }))
    }

    if (sql.startsWith('select id from vehicles where id =')) {
      const [id, name] = values
      return [...vehicles.values()]
        .filter((vehicle) => vehicle.id === id || vehicle.name.toLowerCase() === name.toLowerCase())
        .map(({ id: vehicleId }) => ({ id: vehicleId }))
    }

    if (sql.startsWith('select id from vehicles where lower(name) =')) {
      const [name, excludedId] = values
      return [...vehicles.values()]
        .filter((vehicle) => vehicle.id !== excludedId && vehicle.name.toLowerCase() === name.toLowerCase())
        .map(({ id }) => ({ id }))
    }

    if (sql.startsWith('update vehicles')) {
      const [
        name, category, group, description, image, alt, maxPassengers, maxBags,
        transmission, dailyRate, availability, active, id,
      ] = values
      const vehicle = vehicles.get(id)
      if (!vehicle) return []
      Object.assign(vehicle, {
        name,
        category,
        group_name: group,
        description,
        image,
        alt,
        max_passengers: maxPassengers,
        max_bags: maxBags,
        transmission,
        daily_rate: dailyRate,
        availability,
        active,
      })
      return [{ ...vehicle }]
    }

    if (sql.startsWith('insert into vehicles')) {
      const [
        id, name, category, group, description, image, alt, maxPassengers, maxBags,
        transmission, dailyRate, availability, active,
      ] = values
      const vehicle = {
        id,
        name,
        category,
        group_name: group,
        description,
        image,
        alt,
        max_passengers: maxPassengers,
        max_bags: maxBags,
        transmission,
        daily_rate: dailyRate,
        availability,
        active,
        sort_order: Math.max(0, ...[...vehicles.values()].map(({ sort_order }) => sort_order)) + 1,
      }
      vehicles.set(id, vehicle)
      return [{ ...vehicle }]
    }

    throw new Error(`Unexpected vehicle query in test: ${sql}`)
  }

  return { database, vehicles }
}

function createSiteContentDatabase() {
  let content = null

  async function database(strings, ...values) {
    const sql = strings.join(' ? ').replace(/\s+/g, ' ').trim().toLowerCase()
    if (sql.startsWith('select content from site_content')) {
      return content ? [{ content: structuredClone(content) }] : []
    }
    if (sql.startsWith('insert into site_content')) {
      content = JSON.parse(values[0])
      return [{ content: structuredClone(content) }]
    }
    throw new Error(`Unexpected site-content query in test: ${sql}`)
  }

  return { database, getContent: () => content }
}

async function startServer(databaseClient, authClient) {
  server = createApiServer({ authClient, databaseClient, serveDist: false })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  origin = `http://127.0.0.1:${server.address().port}`
}

function createAdminAuthClient() {
  return {
    getUser: async (token) => token === 'admin-token'
      ? { data: { user: { app_metadata: { role: 'admin' } } }, error: null }
      : { data: { user: null }, error: new Error('Invalid token') },
  }
}

function createNeonDnsError() {
  const cause = new Error('Temporary DNS failure')
  cause.code = 'ENOTFOUND'
  const sourceError = new TypeError('fetch failed')
  sourceError.cause = cause
  const error = new Error('Neon query failed')
  error.sourceError = sourceError
  return error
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

test('Neon-backed account registration creates a private session', async () => {
  const fake = createFakeDatabase()
  await startServer(fake.database)

  const registration = await post('/api/auth/register', {
    firstName: 'Taylor',
    lastName: 'Morgan',
    email: 'taylor@example.com',
    phone: '+1 (555) 555-0123',
    password: 'a-secure-test-password',
    privacyConsent: true,
  })
  assert.equal(registration.status, 201)
  const result = await registration.json()
  assert.equal(result.user.firstName, 'Taylor')
  assert.equal('password_hash' in result.user, false)

  const setCookie = registration.headers.get('set-cookie')
  assert.match(setCookie, /HttpOnly/)
  assert.match(setCookie, /SameSite=Lax/)
  const cookie = setCookie.split(';')[0]

  const currentUser = await fetch(`${origin}/api/auth/me`, {
    headers: { Cookie: cookie },
  })
  assert.equal(currentUser.status, 200)
  assert.equal((await currentUser.json()).user.phone, '+15555550123')
  assert.equal(fake.customers.size, 1)

  const login = await post('/api/auth/login', {
    phone: '+1 555 555 0123',
    password: 'a-secure-test-password',
  })
  assert.equal(login.status, 200)

  const duplicate = await post('/api/auth/register', {
    firstName: 'Taylor',
    lastName: 'Morgan',
    email: 'taylor@example.com',
    phone: '+15555550123',
    password: 'a-secure-test-password',
    privacyConsent: true,
  })
  assert.equal(duplicate.status, 409)

})

test('booking submissions are stored and only retrievable by the owning account', async () => {
  const fake = createFakeDatabase()
  await startServer(fake.database)

  const registration = await post('/api/auth/register', {
    firstName: 'Jordan',
    lastName: 'Lee',
    email: 'jordan@example.com',
    phone: '+1 555 555 0124',
    password: 'another-secure-password',
    privacyConsent: true,
  })
  const cookie = registration.headers.get('set-cookie').split(';')[0]
  const pickupDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const returnDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const bookingDetails = {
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
    fullName: 'Untrusted altered name',
    email: 'changed@example.com',
    phone: '+15555550000',
    bookingFor: 'Myself',
    privacyConsent: true,
  }

  const unauthenticated = await post('/api/bookings', bookingDetails)
  assert.equal(unauthenticated.status, 401)

  const response = await post('/api/bookings', bookingDetails, cookie)
  assert.equal(response.status, 201)
  const saved = (await response.json()).booking
  assert.equal(saved.id, 'BRD-1043')
  assert.equal(fake.bookings.size, 1)

  const fetched = await fetch(`${origin}/api/bookings/${saved.id}`, {
    headers: { Cookie: cookie },
  })
  assert.equal(fetched.status, 200)
  const booking = (await fetched.json()).booking
  assert.equal(booking.vehicle, 'Executive sedan')
  assert.equal(booking.email, 'jordan@example.com')
  assert.equal(booking.fullName, 'Jordan Lee')
  assert.equal(booking.status, 'Pending review')
  assert.ok(fake.statements.some(({ sql }) => sql.includes('insert into bookings')))

  const otherAccount = await post('/api/auth/register', {
    firstName: 'Casey',
    lastName: 'Park',
    email: 'casey@example.com',
    phone: '+1 555 555 0125',
    password: 'another-secure-password',
    privacyConsent: true,
  })
  const otherCookie = otherAccount.headers.get('set-cookie').split(';')[0]
  const privateBooking = await fetch(`${origin}/api/bookings/${saved.id}`, {
    headers: { Cookie: otherCookie },
  })
  assert.equal(privateBooking.status, 404)
})

test('booking requests fail clearly until Neon is configured', async () => {
  await startServer(null)
  const response = await post('/api/bookings', {})
  assert.equal(response.status, 503)
  assert.match((await response.json()).error, /Neon database is not configured/)
})

test('customer directory is admin-only and never returns credential hashes', async () => {
  const fake = createFakeDatabase()
  fake.customers.set('customer-1', {
    id: 'customer-1',
    first_name: 'Taylor',
    last_name: 'Morgan',
    email: 'taylor@example.com',
    phone: '+15555550123',
    password_hash: 'must-not-be-returned',
    password_salt: 'must-not-be-returned',
    created_at: '2026-12-01T10:00:00.000Z',
  })
  await startServer(fake.database, createAdminAuthClient())

  const unauthorized = await fetch(`${origin}/api/admin/customers`)
  assert.equal(unauthorized.status, 401)

  const response = await fetch(`${origin}/api/admin/customers`, {
    headers: { Authorization: 'Bearer admin-token' },
  })
  assert.equal(response.status, 200)
  const customers = (await response.json()).customers
  assert.equal(customers.length, 1)
  assert.equal(customers[0].email, 'taylor@example.com')
  assert.equal('password_hash' in customers[0], false)
  assert.equal('password_salt' in customers[0], false)
})

test('admin manages the complete fleet while public pages only receive visible vehicles', async () => {
  const fake = createVehicleDatabase([
    {
      id: 'executive-sedan',
      name: 'Executive sedan',
      category: 'EXECUTIVE CLASS',
      group_name: 'executive',
      description: 'Comfortable city travel.',
      image: '/images/vehicle-sedan.png',
      alt: 'Silver executive sedan',
      max_passengers: 4,
      max_bags: 2,
      transmission: 'Automatic',
      daily_rate: 150,
      availability: 'Available',
      active: true,
      sort_order: 1,
    },
    {
      id: 'executive-van',
      name: 'Executive van',
      category: 'GROUP TRAVEL',
      group_name: 'van',
      description: 'Group travel.',
      image: '/images/vehicle-van.png',
      alt: 'Executive passenger van',
      max_passengers: 7,
      max_bags: 6,
      transmission: 'Automatic',
      daily_rate: 250,
      availability: 'Available',
      active: false,
      sort_order: 2,
    },
  ])
  await startServer(fake.database, createAdminAuthClient())

  const publicVehicles = await fetch(`${origin}/api/vehicles`)
  assert.equal(publicVehicles.status, 200)
  assert.deepEqual((await publicVehicles.json()).vehicles.map(({ id }) => id), ['executive-sedan'])

  const unauthorized = await fetch(`${origin}/api/admin/vehicles`)
  assert.equal(unauthorized.status, 401)

  const unauthorizedCreate = await fetch(`${origin}/api/admin/vehicles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Unauthorized vehicle',
      picture: '/images/vehicle-sedan.png',
      price: '150',
    }),
  })
  assert.equal(unauthorizedCreate.status, 401)

  const adminVehicles = await fetch(`${origin}/api/admin/vehicles`, {
    headers: { Authorization: 'Bearer admin-token' },
  })
  assert.equal(adminVehicles.status, 200)
  const allVehicles = (await adminVehicles.json()).vehicles
  assert.deepEqual(allVehicles.map(({ id }) => id), ['executive-sedan', 'executive-van'])
  assert.equal(allVehicles[1].active, false)

  const updatedFields = {
    name: 'Executive sedan updated',
    category: 'EXECUTIVE CLASS',
    group: 'suv',
    description: 'Updated description for the public fleet.',
    image: 'https://images.example.com/new-sedan.webp',
    alt: 'Updated silver sedan photo',
    rate: '175.50',
    capacity: '5',
    maxBags: '3',
    transmission: 'Automatic',
    availability: 'Maintenance',
    active: false,
  }
  const update = await fetch(`${origin}/api/admin/vehicles/executive-sedan`, {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updatedFields),
  })
  assert.equal(update.status, 200)
  const updatedVehicle = (await update.json()).vehicle
  assert.equal(updatedVehicle.group, 'suv')
  assert.equal(updatedVehicle.description, updatedFields.description)
  assert.equal(updatedVehicle.image, updatedFields.image)
  assert.equal(updatedVehicle.maxBags, 3)
  assert.equal(updatedVehicle.dailyRate, 175.5)
  assert.equal(updatedVehicle.rate, '$175.50 / day')
  assert.equal(updatedVehicle.active, false)
  assert.deepEqual((await (await fetch(`${origin}/api/vehicles`)).json()).vehicles, [])

  updatedFields.active = true
  const reactivate = await fetch(`${origin}/api/admin/vehicles/executive-sedan`, {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updatedFields),
  })
  assert.equal(reactivate.status, 200)
  const visibleAgain = (await (await fetch(`${origin}/api/vehicles`)).json()).vehicles
  assert.equal(visibleAgain.length, 1)
  assert.equal(visibleAgain[0].name, updatedFields.name)

  const newVehicle = {
    name: 'Premium crossover',
    category: 'SUV COLLECTION',
    group: 'suv',
    description: 'A new vehicle added by the admin.',
    picture: '/images/vehicle-suv.png',
    alt: 'Premium crossover',
    price: '210',
    capacity: '6',
    maxBags: '4',
    transmission: 'Automatic',
    availability: 'Available',
  }
  const creation = await fetch(`${origin}/api/admin/vehicles`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(newVehicle),
  })
  assert.equal(creation.status, 201)
  const createdVehicle = (await creation.json()).vehicle
  assert.equal(createdVehicle.active, true)
  assert.equal(createdVehicle.image, newVehicle.picture)
  assert.equal(createdVehicle.dailyRate, Number(newVehicle.price))
  assert.equal(createdVehicle.group, newVehicle.group)

  const publicAfterCreation = await fetch(`${origin}/api/vehicles`)
  assert.equal(publicAfterCreation.status, 200)
  const publicVehiclesAfterCreation = (await publicAfterCreation.json()).vehicles
  assert.equal(publicVehiclesAfterCreation.some(({ id }) => id === createdVehicle.id), true)
  assert.equal(
    publicVehiclesAfterCreation.find(({ id }) => id === createdVehicle.id)?.name,
    newVehicle.name,
  )
})

test('admin overview fetches dashboard data behind one authenticated request', async () => {
  const statements = []
  const database = async (strings) => {
    const sql = strings.join(' ').replace(/\s+/g, ' ').trim().toLowerCase()
    statements.push(sql)
    if (
      sql.includes('from vehicles')
      || sql.includes('from bookings')
      || sql.includes('from customer_accounts')
      || sql.includes('from contact_inquiries')
    ) return []
    throw new Error(`Unexpected overview query in test: ${sql}`)
  }
  let authCalls = 0
  const authClient = {
    getUser: async (token) => {
      authCalls += 1
      if (token === 'admin-token') {
        return { data: { user: { app_metadata: { role: 'admin' } } }, error: null }
      }
      if (token === 'member-token') {
        return { data: { user: { app_metadata: {} } }, error: null }
      }
      return { data: { user: null }, error: new Error('Invalid token') }
    },
  }
  await startServer(database, authClient)

  const unauthorized = await fetch(`${origin}/api/admin/overview`)
  assert.equal(unauthorized.status, 401)

  const response = await fetch(`${origin}/api/admin/overview`, {
    headers: { Authorization: 'Bearer admin-token' },
  })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    vehicles: [],
    bookings: [],
    customers: [],
    inquiries: [],
  })

  const nonAdmin = await fetch(`${origin}/api/admin/overview`, {
    headers: { Authorization: 'Bearer member-token' },
  })
  assert.equal(nonAdmin.status, 403)

  const invalidSession = await fetch(`${origin}/api/admin/overview`, {
    headers: { Authorization: 'Bearer invalid-token' },
  })
  assert.equal(invalidSession.status, 401)

  assert.equal(authCalls, 3)
  assert.equal(statements.length, 4)
})

test('public fleet reads retry once after a transient Neon DNS failure', async () => {
  let attempts = 0
  const database = async (strings) => {
    if (!strings.join(' ').includes('FROM vehicles')) {
      throw new Error('Unexpected database query in test')
    }
    attempts += 1
    if (attempts === 1) throw createNeonDnsError()
    return []
  }
  await startServer(database)

  const response = await fetch(`${origin}/api/vehicles`)
  assert.equal(response.status, 200)
  assert.deepEqual((await response.json()).vehicles, [])
  assert.equal(attempts, 2)
})

test('persistent Neon DNS failures return a clear service-unavailable response', async () => {
  let attempts = 0
  const database = async () => {
    attempts += 1
    throw createNeonDnsError()
  }
  await startServer(database)

  const response = await fetch(`${origin}/api/vehicles`)
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), {
    error: 'The Neon database is temporarily unreachable. Please try again shortly.',
  })
  assert.equal(attempts, 2)
})

test('website content is public to read and only administrators can update it', async () => {
  const fake = createSiteContentDatabase()
  await startServer(fake.database, createAdminAuthClient())

  const publicDefaults = await fetch(`${origin}/api/site-content`)
  assert.equal(publicDefaults.status, 200)
  assert.equal((await publicDefaults.json()).content.home.hero.title, defaultSiteContent.home.hero.title)

  const unauthorizedRead = await fetch(`${origin}/api/admin/site-content`)
  assert.equal(unauthorizedRead.status, 401)
  const unauthorizedWrite = await fetch(`${origin}/api/admin/site-content`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: defaultSiteContent }),
  })
  assert.equal(unauthorizedWrite.status, 401)

  const updatedContent = structuredClone(defaultSiteContent)
  updatedContent.home.hero.title = 'Admin-managed headline'
  updatedContent.contact.details.email = 'hello@burda.example'
  const save = await fetch(`${origin}/api/admin/site-content`, {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content: updatedContent }),
  })
  assert.equal(save.status, 200)
  assert.equal((await save.json()).content.home.hero.title, 'Admin-managed headline')

  const publicUpdated = await fetch(`${origin}/api/site-content`)
  assert.equal((await publicUpdated.json()).content.contact.details.email, 'hello@burda.example')

  const invalidContent = structuredClone(updatedContent)
  invalidContent.home.hero.title = {}
  const invalidSave = await fetch(`${origin}/api/admin/site-content`, {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content: invalidContent }),
  })
  assert.equal(invalidSave.status, 400)
  assert.equal(fake.getContent().home.hero.title, 'Admin-managed headline')
})
