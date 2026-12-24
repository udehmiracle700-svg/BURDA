const bookingContextKeys = [
  'service',
  'vehicle',
  'pickupLocation',
  'returnLocation',
  'pickupDate',
  'returnDate',
]

export async function apiRequest(path, { body, headers, ...options } = {}) {
  const response = await fetch(`/api${path.startsWith('/') ? path : `/${path}`}`, {
    ...options,
    credentials: 'same-origin',
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }

  if (!response.ok) {
    const error = new Error(result.error || `Request failed (${response.status}).`)
    error.status = response.status
    throw error
  }

  return result
}

export function bookingReturnUrl() {
  const current = new URLSearchParams(window.location.search)
  const next = new URLSearchParams({ booking: 'vehicle' })
  for (const key of bookingContextKeys) {
    const value = current.get(key)
    if (value) next.set(key, value)
  }
  return `/?${next.toString()}`
}

export function bookingAccessUrl(initialValues = {}, page = 'login.html') {
  const params = new URLSearchParams()
  const context = {
    service: initialValues.serviceType,
    vehicle: initialValues.vehicle,
    pickupLocation: initialValues.pickupLocation,
    returnLocation: initialValues.returnLocation,
    pickupDate: initialValues.pickupDate,
    returnDate: initialValues.returnDate,
  }
  for (const [key, value] of Object.entries(context)) {
    if (value) params.set(key, value)
  }
  const query = params.toString()
  return query ? `/${page}?${query}` : `/${page}`
}
