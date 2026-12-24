import { useEffect, useRef, useState } from 'react'
import { useScrollReveal } from './useScrollReveal'
import { useSiteContent } from './siteContentContext'
import { invalidateVehicleCatalog } from './useVehicleCatalog'
import './AdminPreview.css'

const navigation = [
  { id: 'overview', label: 'Overview', symbol: '◫' },
  { id: 'vehicles', label: 'Vehicles', symbol: '▰' },
  { id: 'bookings', label: 'Bookings', symbol: '▤' },
  { id: 'customers', label: 'Customers', symbol: '◉' },
  { id: 'inquiries', label: 'Inquiries', symbol: '✉' },
  { id: 'content', label: 'Website content', symbol: '✎' },
]

function routeFor(section, extras = {}) {
  const search = new URLSearchParams({ section, ...extras })
  return `/admin?${search.toString()}`
}

const adminSectionRequests = {
  vehicles: { path: '/api/admin/vehicles', responseKey: 'vehicles', dataKey: 'vehicles' },
  bookings: { path: '/api/admin/bookings', responseKey: 'bookings', dataKey: 'bookings' },
  customers: { path: '/api/admin/customers', responseKey: 'customers', dataKey: 'customers' },
  inquiries: { path: '/api/admin/inquiries', responseKey: 'inquiries', dataKey: 'inquiries' },
  content: { path: '/api/admin/site-content', responseKey: 'content', dataKey: 'siteContent' },
}

async function adminRequest(path, accessToken, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`)
  return result
}

const pendingAdminReads = new Map()

function adminReadRequest(path, accessToken) {
  const key = `${path}:${accessToken}`
  const pendingRequest = pendingAdminReads.get(key)
  if (pendingRequest) return pendingRequest

  const request = adminRequest(path, accessToken)
  pendingAdminReads.set(key, request)
  void request.then(
    () => {
      if (pendingAdminReads.get(key) === request) pendingAdminReads.delete(key)
    },
    () => {
      if (pendingAdminReads.get(key) === request) pendingAdminReads.delete(key)
    },
  )
  return request
}

function AdminNavigation({ section, onSignOut }) {
  const { content } = useSiteContent()

  return (
    <>
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/admin" aria-label="BURDA operations">
          <img src={content.global.logo} alt="" />
        </a>
        <p className="admin-sidebar__label">OPERATIONS</p>
        <nav className="admin-sidebar__nav" aria-label="Admin navigation">
          {navigation.map((item) => (
            <a
              aria-current={section === item.id ? 'page' : undefined}
              className={section === item.id ? 'is-active' : ''}
              href={routeFor(item.id)}
              key={item.id}
            >
              <span aria-hidden="true">{item.symbol}</span>
              {item.label}
              {section === item.id && <span className="admin-sidebar__indicator" aria-hidden="true" />}
            </a>
          ))}
        </nav>
        <div className="admin-sidebar__card">
          <strong>Simply in control.</strong>
          <p>Manage vehicles, rates and requests from one clear workspace.</p>
        </div>
        <a className="admin-sidebar__website" href="/#home">
          <span aria-hidden="true">←</span> View website
        </a>
        <p className="admin-sidebar__footnote">NEON DATABASE<br />Live records</p>
      </aside>
      <div className="admin-mobile-navigation">
        <p className="admin-mobile-navigation__brand">BURDA <span>/ OPERATIONS</span></p>
        <nav aria-label="Admin navigation">
          {navigation.map((item) => (
            <a
              aria-current={section === item.id ? 'page' : undefined}
              className={section === item.id ? 'is-active' : ''}
              href={routeFor(item.id)}
              key={item.id}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <button className="admin-mobile-navigation__sign-out" onClick={onSignOut} type="button">
          Sign out
        </button>
      </div>
    </>
  )
}

function AdminTopbar({ section, email, onSignOut }) {
  const activeSection = navigation.find((item) => item.id === section)?.label ?? 'Overview'

  return (
    <header className="admin-topbar">
      <p><span>Operations</span><span aria-hidden="true">/</span>{activeSection}</p>
      <div className="admin-topbar__actions">
        <span className="admin-topbar__email">{email}</span>
        <button className="admin-sign-out" onClick={onSignOut} type="button">Sign out</button>
      </div>
    </header>
  )
}

function PageHeading({ eyebrow, title, mobileTitle, description, action, className = '' }) {
  return (
    <div className={`admin-page-heading ${className}`} data-reveal>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>
          <span className={mobileTitle ? 'admin-page-heading__desktop-title' : undefined}>{title}</span>
          {mobileTitle && <span className="admin-page-heading__mobile-title">{mobileTitle}</span>}
        </h1>
        {description && <p className="admin-page-heading__description">{description}</p>}
      </div>
      {action}
    </div>
  )
}

function StatusBadge({ status }) {
  const className = status.toLowerCase().replace(/\s+/g, '-')
  return <span className={`admin-status admin-status--${className}`}>{status}</span>
}

function BookingRows({ bookings, compact = false, selectedId }) {
  const rows = compact ? bookings.slice(0, 3) : bookings
  return (
    <div className={`admin-booking-list${compact ? ' admin-booking-list--compact' : ''}`}>
      {!compact && (
        <div className="admin-booking-list__head" aria-hidden="true">
          <span>REQUEST</span><span>VEHICLE &amp; ROUTE</span><span>DATES</span><span>STATUS</span><span>VALUE</span><span />
        </div>
      )}
      {rows.length === 0 && <p className="admin-empty-state">No booking requests have been submitted yet.</p>}
      {rows.map((booking, index) => (
        <a
          className={`admin-booking-row${booking.id === selectedId ? ' admin-booking-row--selected' : ''}`}
          data-reveal
          href={routeFor('bookings', { id: booking.id })}
          key={booking.id}
          style={{ '--reveal-order': index }}
        >
          <span className="admin-booking-row__request">
            <strong>{booking.customer}</strong>
            <small>{booking.id}</small>
          </span>
          <span className="admin-booking-row__vehicle">
            <strong>{booking.vehicle}</strong>
            <small>{booking.route}</small>
          </span>
          <span className="admin-booking-row__dates">{booking.dates}</span>
          <span className="admin-booking-row__status"><StatusBadge status={booking.status} /></span>
          <span className="admin-booking-row__value">{booking.total}<small> · {booking.duration}</small></span>
          <span className="admin-booking-row__action" aria-hidden="true">Review →</span>
        </a>
      ))}
    </div>
  )
}

function OverviewPage({ vehicles, bookings, customers, inquiries }) {
  const metrics = [
    { label: 'Vehicles on website', value: vehicles.filter((vehicle) => vehicle.active).length },
    {
      label: 'Ready to book',
      value: vehicles.filter((vehicle) => vehicle.active && vehicle.availability === 'Available').length,
    },
    { label: 'Pending requests', value: bookings.filter((booking) => booking.status === 'Pending review').length },
    { label: 'Customer accounts', value: customers.length },
    { label: 'New inquiries', value: inquiries.filter((inquiry) => inquiry.status === 'New').length },
  ]

  return (
    <>
      <PageHeading
        eyebrow="OPERATIONS AT A GLANCE"
        title="Your day. In motion."
        description="Live fleet and booking data"
      />
      <div className="admin-metrics">
        {metrics.map((metric, index) => (
          <article
            className="admin-metric"
            data-reveal
            key={metric.label}
            style={{ '--reveal-order': index }}
          >
            <p>{metric.label}</p>
            <strong>{metric.value}</strong>
          </article>
        ))}
      </div>
      <section className="admin-panel admin-recent-panel" data-reveal>
        <div className="admin-panel__heading">
          <div>
            <p className="eyebrow">LATEST REQUESTS</p>
            <h2>Recent bookings</h2>
          </div>
          <a href={routeFor('bookings')}>View all <span aria-hidden="true">↗</span></a>
        </div>
        <BookingRows bookings={bookings} compact />
      </section>
      <div className="admin-overview-bottom">
        <section className="admin-readiness" data-reveal>
          <p className="eyebrow">FLEET READINESS</p>
          <h2>Fleet readiness</h2>
          <dl>
            {vehicles.map((vehicle) => (
              <div key={vehicle.id}>
                <dt>{vehicle.name}</dt>
                <dd>{vehicle.active ? vehicle.availability : 'Hidden from website'}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="admin-keep-moving" data-reveal>
          <h2>Keep things moving.</h2>
          <a className="button button--primary" href={routeFor('vehicles')}>
            Manage vehicles <span aria-hidden="true">↗</span>
          </a>
          <a className="admin-keep-moving__bookings" href={routeFor('bookings')}>Review all bookings →</a>
          <a className="admin-keep-moving__bookings" href={routeFor('inquiries')}>Review inquiries →</a>
          <p>Fleet and booking updates are stored in Neon.</p>
        </section>
      </div>
    </>
  )
}

function VehicleFields({
  values,
  onChange,
  onCancel,
  errorMessage,
  submitting,
  submitLabel,
  autoFocusName = false,
}) {
  return (
    <>
      <VehicleImagePreview
        alt={values.alt || values.name || 'Vehicle preview'}
        src={values.image}
      />
      <label>
        Vehicle name
        <input
          autoFocus={autoFocusName}
          maxLength="100"
          name="name"
          onChange={onChange}
          required
          value={values.name}
        />
      </label>
      <label>
        Category
        <input maxLength="60" name="category" onChange={onChange} required value={values.category} />
      </label>
      <label>
        Vehicle group
        <select name="group" onChange={onChange} value={values.group}>
          <option value="executive">Executive cars</option>
          <option value="suv">SUVs</option>
          <option value="van">Vans &amp; groups</option>
        </select>
      </label>
      <label>
        Description
        <textarea maxLength="500" name="description" onChange={onChange} required value={values.description} />
      </label>
      <label>
        Picture URL or /images/ path
        <input maxLength="2048" name="image" onChange={onChange} required value={values.image} />
      </label>
      <label>
        Image description
        <input maxLength="200" name="alt" onChange={onChange} required value={values.alt} />
      </label>
      <label>
        Daily price · USD
        <input min="1" max="100000" name="rate" onChange={onChange} required step="0.01" type="number" value={values.rate} />
      </label>
      <label>
        Passenger capacity
        <input min="1" max="12" name="capacity" onChange={onChange} required type="number" value={values.capacity} />
      </label>
      <label>
        Bag capacity
        <input min="0" max="20" name="maxBags" onChange={onChange} required type="number" value={values.maxBags} />
      </label>
      <label>
        Transmission
        <input maxLength="40" name="transmission" onChange={onChange} required value={values.transmission} />
      </label>
      <label>
        Availability
        <select name="availability" onChange={onChange} value={values.availability}>
          <option>Available</option>
          <option>Reserved</option>
          <option>Maintenance</option>
        </select>
      </label>
      <label className="admin-vehicle-editor__visibility">
        <input
          checked={values.active}
          name="active"
          onChange={onChange}
          type="checkbox"
        />
        Show this vehicle on the public website
      </label>
      {errorMessage && <p className="admin-form-error" role="alert">{errorMessage}</p>}
      <div className="admin-add-vehicle__actions">
        <button className="button button--primary" disabled={submitting} type="submit">
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button className="admin-sign-out" disabled={submitting} onClick={onCancel} type="button">
            Cancel
          </button>
        )}
      </div>
    </>
  )
}

function VehicleImagePreview({ src, alt }) {
  const [failedSrc, setFailedSrc] = useState('')
  const failed = failedSrc === src

  return (
    <div className="admin-vehicle-editor__preview">
      <div className="admin-vehicle-editor__preview-frame">
        {src && !failed ? (
          <img
            alt={alt}
            onError={() => setFailedSrc(src)}
            src={src}
          />
        ) : (
          <span>{src ? 'Preview unavailable' : 'Vehicle image preview'}</span>
        )}
      </div>
      <div>
        <strong>Vehicle image preview</strong>
        <p>
          Add an HTTPS image URL or a path under <code>/images/</code>.
          The preview updates as the picture field changes.
        </p>
      </div>
    </div>
  )
}

function AddVehicleDialog({
  creating,
  createError,
  newVehicle,
  onChange,
  onClose,
  onSubmit,
}) {
  return (
    <div
      className="admin-add-vehicle-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        aria-labelledby="add-vehicle-dialog-title"
        aria-modal="true"
        className="admin-panel admin-vehicle-editor admin-add-vehicle"
        id="admin-add-vehicle-form"
        role="dialog"
      >
        <div className="admin-add-vehicle__header">
          <div>
            <p className="eyebrow">NEW DATABASE VEHICLE</p>
            <h2 id="add-vehicle-dialog-title">Add a vehicle</h2>
          </div>
          <button
            aria-label="Close add vehicle form"
            className="admin-add-vehicle__close"
            disabled={creating}
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <VehicleFields
            autoFocusName
            submitting={creating}
            errorMessage={createError}
            onCancel={onClose}
            onChange={onChange}
            submitLabel="Add vehicle"
            values={newVehicle}
          />
        </form>
      </section>
    </div>
  )
}

function VehicleCard({ vehicle, selected, index }) {
  return (
    <a
      className={`admin-vehicle-card${selected ? ' is-selected' : ''}`}
      data-reveal
      href={routeFor('vehicles', { vehicle: vehicle.id })}
      aria-current={selected ? 'true' : undefined}
      style={{ '--reveal-order': index }}
    >
      <img src={vehicle.image} alt="" />
      <span className="admin-vehicle-card__body">
        <span className="admin-vehicle-card__top">
          <strong>{vehicle.name}</strong>
        </span>
        <span className="admin-vehicle-card__meta">
          {vehicle.active ? 'Visible on website' : 'Hidden from website'}
        </span>
        <span className="admin-vehicle-card__rate">{vehicle.rate}</span>
        <StatusBadge status={vehicle.availability} />
        <span className="admin-vehicle-card__edit">Edit details →</span>
      </span>
    </a>
  )
}

function vehicleFormValues(vehicle) {
  return {
    name: vehicle.name,
    category: vehicle.category,
    group: vehicle.group,
    description: vehicle.description,
    image: vehicle.image,
    alt: vehicle.alt,
    rate: Number(vehicle.dailyRate).toFixed(2),
    availability: vehicle.availability,
    capacity: String(vehicle.maxPassengers),
    maxBags: String(vehicle.maxBags),
    transmission: vehicle.transmission,
    active: vehicle.active,
  }
}

const emptyNewVehicle = {
  name: '',
  category: 'EXECUTIVE CLASS',
  group: 'executive',
  description: '',
  image: '/images/vehicle-sedan.png',
  alt: '',
  capacity: '4',
  maxBags: '2',
  transmission: 'Automatic',
  rate: '150',
  availability: 'Available',
  active: true,
}

function VehiclesPage({ vehicleId, vehicles, accessToken, onSave, onCreate }) {
  const [selectedVehicleId, setSelectedVehicleId] = useState(vehicleId)
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedVehicleId) || vehicles[0]
  const [values, setValues] = useState(() => (
    selectedVehicle ? vehicleFormValues(selectedVehicle) : null
  ))
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [newVehicle, setNewVehicle] = useState(emptyNewVehicle)

  useEffect(() => {
    if (!adding) return undefined

    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !creating) setAdding(false)
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [adding, creating])

  const updateValue = (event) => {
    const { name, value } = event.target
    const nextValue = event.target.type === 'checkbox' ? event.target.checked : value
    setValues((current) => ({ ...current, [name]: nextValue }))
    setSaved(false)
    setErrorMessage('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setErrorMessage('')
    try {
      const result = await adminRequest(
        `/api/admin/vehicles/${encodeURIComponent(selectedVehicle.id)}`,
        accessToken,
        { method: 'PUT', body: JSON.stringify(values) },
      )
      onSave(result.vehicle)
      setValues(vehicleFormValues(result.vehicle))
      setSaved(true)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Vehicle changes could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreating(true)
    setCreateError('')
    try {
      const result = await adminRequest('/api/admin/vehicles', accessToken, {
        method: 'POST',
        body: JSON.stringify(newVehicle),
      })
      onCreate(result.vehicle)
      setSelectedVehicleId(result.vehicle.id)
      setValues(vehicleFormValues(result.vehicle))
      setSaved(false)
      setErrorMessage('')
      const url = new URL(window.location.href)
      url.searchParams.set('vehicle', result.vehicle.id)
      window.history.replaceState(window.history.state, '', url)
      setAdding(false)
      setNewVehicle({ ...emptyNewVehicle })
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : 'Vehicle could not be added.')
    } finally {
      setCreating(false)
    }
  }

  const updateNewVehicle = (event) => {
    const { name, value } = event.target
    const nextValue = event.target.type === 'checkbox' ? event.target.checked : value
    setNewVehicle((current) => ({ ...current, [name]: nextValue }))
    setCreateError('')
  }

  if (!selectedVehicle || !values) {
    return (
      <>
        <PageHeading
          action={(
            <button
              aria-controls="admin-add-vehicle-form"
              aria-expanded={adding}
              className="button button--primary"
              onClick={() => setAdding(true)}
              type="button"
            >
              Add a vehicle
            </button>
          )}
          eyebrow="FLEET"
          title="Your vehicles"
        />
        {adding && (
          <AddVehicleDialog
            createError={createError}
            creating={creating}
            newVehicle={newVehicle}
            onChange={updateNewVehicle}
            onClose={() => setAdding(false)}
            onSubmit={handleCreate}
          />
        )}
        <p className="admin-empty-state">No vehicles are in the database yet.</p>
      </>
    )
  }

  return (
    <>
      <PageHeading
        action={(
          <button
            aria-controls="admin-add-vehicle-form"
            aria-expanded={adding}
            className="button button--primary"
            onClick={() => {
              setAdding((current) => !current)
              setCreateError('')
            }}
            type="button"
          >
            {adding ? 'Close form' : 'Add a vehicle'}
          </button>
        )}
        className="admin-page-heading--vehicles"
        eyebrow="OPERATIONS AT A GLANCE"
        title="The fleet, at your fingertips."
        mobileTitle="Your fleet. Under control."
      />
      {adding && (
        <AddVehicleDialog
          createError={createError}
          creating={creating}
          newVehicle={newVehicle}
          onChange={updateNewVehicle}
          onClose={() => setAdding(false)}
          onSubmit={handleCreate}
        />
      )}
      <div className="admin-vehicle-section-heading" data-reveal>
        <h2>Your vehicles</h2>
        <p>Edit vehicle details, pricing, availability, and public visibility.</p>
      </div>
      <div className="admin-vehicles-layout">
        <section className="admin-panel admin-inventory" data-reveal>
          <div className="admin-panel__heading">
            <div>
              <p className="eyebrow">FLEET OVERVIEW</p>
              <h2>All vehicles <span>{vehicles.length.toString().padStart(2, '0')}</span></h2>
            </div>
            <span className="admin-small-note">Neon inventory</span>
          </div>
          <div className="admin-vehicle-list">
            {vehicles.map((vehicle, index) => (
              <VehicleCard
                key={vehicle.id}
                selected={vehicle.id === selectedVehicle.id}
                index={index}
                vehicle={vehicle}
              />
            ))}
          </div>
        </section>
        <section className="admin-panel admin-vehicle-editor" data-reveal id="vehicle-editor">
          <div className="admin-panel__heading">
            <div>
              <p className="eyebrow">DATABASE VEHICLE</p>
              <h2>Edit vehicle</h2>
            </div>
          </div>
          <form onSubmit={handleSubmit}>
            <VehicleFields
              errorMessage={errorMessage}
              onChange={updateValue}
              submitting={saving}
              submitLabel="Save vehicle changes"
              values={values}
            />
            {saved && <p className="admin-form-success" role="status">Vehicle changes saved to Neon.</p>}
            <p className="admin-form-note">Changes are saved to the Neon database.</p>
          </form>
        </section>
      </div>
    </>
  )
}

function BookingsPage({ bookingId, bookings, accessToken, onStatusChange }) {
  const selectedBooking = bookings.find((booking) => booking.id === bookingId) || bookings[0]
  const [updating, setUpdating] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const updateStatus = async (status) => {
    setUpdating(true)
    setErrorMessage('')
    try {
      await adminRequest(`/api/admin/bookings/${encodeURIComponent(selectedBooking.id)}`, accessToken, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      onStatusChange(selectedBooking.id, status)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Booking status could not be updated.')
    } finally {
      setUpdating(false)
    }
  }

  if (!selectedBooking) {
    return (
      <>
        <PageHeading eyebrow="BOOKING REQUESTS" title="Every request. In view." />
        <p className="admin-empty-state">No booking requests have been submitted yet.</p>
        <BookingRows bookings={bookings} />
      </>
    )
  }

  return (
    <>
      <PageHeading
        eyebrow="OPERATIONS AT A GLANCE"
        title="Every request. In view."
      />
      <div className="admin-bookings-layout">
        <section className="admin-panel admin-bookings-panel" data-reveal>
          <div className="admin-panel__heading">
            <div>
              <h2>Recent bookings</h2>
              <p className="eyebrow">NEON DATABASE</p>
            </div>
            <span className="admin-small-note">{bookings.length.toString().padStart(2, '0')} total</span>
          </div>
          <BookingRows bookings={bookings} selectedId={selectedBooking.id} />
        </section>
        <section className="admin-panel admin-selected-booking" data-reveal>
          <div className="admin-selected-booking__details">
            <div className="admin-panel__heading">
              <div>
                <p className="eyebrow">SELECTED REQUEST · {selectedBooking.id}</p>
                <h2>{selectedBooking.customer}</h2>
              </div>
            </div>
            <div className="admin-booking-details">
              <div><span>CUSTOMER</span><strong>{selectedBooking.email}</strong></div>
              <div><span>JOURNEY</span><strong>{selectedBooking.vehicle} · {selectedBooking.detailRoute}</strong></div>
              <div><span>DATES</span><strong>{selectedBooking.detailDates}</strong></div>
              <div><span>REQUEST TOTAL</span><strong>{selectedBooking.total} · {selectedBooking.duration} × {selectedBooking.dailyRate}</strong></div>
            </div>
          </div>
          <div className="admin-selected-booking__actions">
            <StatusBadge status={selectedBooking.status} />
            {selectedBooking.status === 'Pending review' && (
              <button
                className="button button--primary"
                disabled={updating}
                onClick={() => updateStatus('Confirmed')}
                type="button"
              >
                {updating ? 'Saving…' : 'Confirm booking'}
                <span aria-hidden="true">↗</span>
              </button>
            )}
            {selectedBooking.status === 'Confirmed' && (
              <button
                className="button button--primary"
                disabled={updating}
                onClick={() => updateStatus('Completed')}
                type="button"
              >
                {updating ? 'Saving…' : 'Mark completed'}
                <span aria-hidden="true">↗</span>
              </button>
            )}
            {errorMessage && <p className="admin-form-error" role="alert">{errorMessage}</p>}
            <p>Status changes are saved to Neon.</p>
          </div>
        </section>
      </div>
    </>
  )
}

function InquiriesPage({ accessToken, inquiries, onStatusChange }) {
  const [updatingId, setUpdatingId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function markResponded(inquiry) {
    setUpdatingId(inquiry.id)
    setErrorMessage('')
    try {
      await adminRequest(`/api/admin/inquiries/${encodeURIComponent(inquiry.id)}`, accessToken, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Responded' }),
      })
      onStatusChange(inquiry.id, 'Responded')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Inquiry status could not be updated.')
    } finally {
      setUpdatingId('')
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="CUSTOMER MESSAGES"
        title="Every inquiry. In view."
        description="Messages submitted through the BURDA contact form."
      />
      {errorMessage && <p className="admin-form-error" role="alert">{errorMessage}</p>}
      {inquiries.length === 0 ? (
        <p className="admin-empty-state">No inquiries have been submitted yet.</p>
      ) : (
        <div className="admin-inquiry-list">
          {inquiries.map((inquiry) => (
            <article className="admin-panel admin-inquiry-card" key={inquiry.id}>
              <div className="admin-inquiry-card__heading">
                <div>
                  <p className="eyebrow">{inquiry.inquiry_type} · {new Date(inquiry.created_at).toLocaleString()}</p>
                  <h2>{inquiry.name}</h2>
                </div>
                <StatusBadge status={inquiry.status} />
              </div>
              <div className="admin-inquiry-card__contact">
                <a href={`mailto:${encodeURIComponent(inquiry.email)}`}>{inquiry.email}</a>
                {inquiry.phone && <a href={`tel:${encodeURIComponent(inquiry.phone)}`}>{inquiry.phone}</a>}
              </div>
              <p className="admin-inquiry-card__message">{inquiry.message}</p>
              {inquiry.status === 'New' && (
                <button
                  className="button button--primary"
                  disabled={updatingId === inquiry.id}
                  onClick={() => markResponded(inquiry)}
                  type="button"
                >
                  {updatingId === inquiry.id ? 'Saving…' : 'Mark responded'}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  )
}

function CustomersPage({ customers }) {
  const [search, setSearch] = useState('')
  const normalizedSearch = search.trim().toLowerCase()
  const visibleCustomers = customers.filter((customer) => (
    `${customer.first_name} ${customer.last_name} ${customer.email} ${customer.phone}`
      .toLowerCase()
      .includes(normalizedSearch)
  ))

  return (
    <>
      <PageHeading
        eyebrow="CUSTOMER ACCOUNTS"
        title="People behind the journeys."
        description="Customer account details are saved in Neon and shown here for booking support."
      />
      <section className="admin-panel admin-customer-panel" data-reveal>
        <div className="admin-panel__heading">
          <div>
            <p className="eyebrow">NEON DATABASE</p>
            <h2>Customer directory</h2>
          </div>
          <span className="admin-small-note">Neon · Latest {customers.length} accounts</span>
        </div>
        <label className="admin-customer-search">
          <span>Search customers</span>
          <input
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email or phone"
            type="search"
            value={search}
          />
        </label>
        {visibleCustomers.length === 0 ? (
          <p className="admin-empty-state">
            {customers.length === 0
              ? 'No customer accounts have been created yet.'
              : 'No customers match your search.'}
          </p>
        ) : (
          <div className="admin-customer-table-wrap">
            <table className="admin-customer-table">
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Email</th>
                  <th scope="col">Phone</th>
                  <th scope="col">Joined</th>
                </tr>
              </thead>
              <tbody>
                {visibleCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <th scope="row">{customer.first_name} {customer.last_name}</th>
                    <td><a href={`mailto:${encodeURIComponent(customer.email)}`}>{customer.email}</a></td>
                    <td><a href={`tel:${encodeURIComponent(customer.phone)}`}>{customer.phone}</a></td>
                    <td>{new Date(customer.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

const siteContentSections = [
  { id: 'global', label: 'Brand & navigation' },
  { id: 'footer', label: 'Footer' },
  { id: 'home', label: 'Home page' },
  { id: 'fleet', label: 'Fleet page' },
  { id: 'services', label: 'Services page' },
  { id: 'about', label: 'About page' },
  { id: 'contact', label: 'Contact page' },
]

function contentFieldLabel(path) {
  return path.map((part) => {
    if (/^\d+$/.test(part)) return `Item ${Number(part) + 1}`
    return part
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/^./, (letter) => letter.toUpperCase())
  }).join(' / ')
}

function updateContentAtPath(content, path, value) {
  if (path.length === 0) return value
  const [key, ...remaining] = path
  if (Array.isArray(content)) {
    return content.map((item, index) => (
      index === Number(key) ? updateContentAtPath(item, remaining, value) : item
    ))
  }
  return {
    ...content,
    [key]: updateContentAtPath(content[key], remaining, value),
  }
}

function SiteContentFields({ value, path, onChange }) {
  if (typeof value === 'string') {
    const imageField = ['image', 'shadowImage', 'logo', 'favicon'].includes(path[path.length - 1])
    return (
      <label className="admin-content-field">
        <span>{contentFieldLabel(path)}</span>
        {imageField ? (
          <input
            maxLength="2048"
            onChange={(event) => onChange(path, event.target.value)}
            value={value}
          />
        ) : (
          <textarea
            maxLength="2000"
            onChange={(event) => onChange(path, event.target.value)}
            rows={Math.min(5, Math.max(2, Math.ceil(value.length / 90)))}
            value={value}
          />
        )}
        {imageField && <small>Use a path under /images/ or an HTTPS image URL.</small>}
      </label>
    )
  }

  if (Array.isArray(value)) {
    return (
      <div className="admin-content-list">
        <h3>{contentFieldLabel(path)}</h3>
        {value.map((item, index) => (
          <SiteContentFields
            key={`${path.join('-')}-${index}`}
            onChange={onChange}
            path={[...path, String(index)]}
            value={item}
          />
        ))}
      </div>
    )
  }

  return (
    <fieldset className="admin-content-group">
      <legend>{contentFieldLabel(path)}</legend>
      <div className="admin-content-grid">
        {Object.entries(value).map(([key, child]) => (
          <SiteContentFields
            key={[...path, key].join('-')}
            onChange={onChange}
            path={[...path, key]}
            value={child}
          />
        ))}
      </div>
    </fieldset>
  )
}

function WebsiteContentPage({ content, onSave }) {
  const [values, setValues] = useState(content)
  const [section, setSection] = useState('home')
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [saved, setSaved] = useState(false)

  function updateField(path, value) {
    setValues((current) => updateContentAtPath(current, path, value))
    setErrorMessage('')
    setSaved(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setErrorMessage('')
    setSaved(false)
    try {
      const result = await onSave(values)
      setValues(result)
      setSaved(true)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Website content could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="WEBSITE CONTENT"
        title="Your words, across the website."
        description="Edit the public pages, contact details, FAQs and footer. Changes are saved to Neon."
      />
      <section className="admin-panel admin-content-panel">
        <nav className="admin-content-tabs" aria-label="Website content sections">
          {siteContentSections.map((item) => (
            <button
              aria-pressed={section === item.id}
              className={section === item.id ? 'is-active' : ''}
              key={item.id}
              onClick={() => setSection(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </nav>
        <form className="admin-content-form" onSubmit={handleSubmit}>
          <SiteContentFields
            onChange={updateField}
            path={[section]}
            value={values[section]}
          />
          {errorMessage && <p className="admin-form-error" role="alert">{errorMessage}</p>}
          {saved && <p className="admin-form-success" role="status">Website content saved successfully.</p>}
          <div className="admin-content-actions">
            <button className="button button--primary" disabled={saving} type="submit">
              {saving ? 'Saving…' : 'Save website content'}
            </button>
            <p className="admin-form-note">Public pages use these saved values when they load.</p>
          </div>
        </form>
      </section>
    </>
  )
}

export function AdminPreview({ section, bookingId, vehicleId, email, onSignOut, accessToken }) {
  const pageRef = useRef(null)
  const { setContent: setPublicContent } = useSiteContent()
  const [data, setData] = useState(null)
  const [dataSection, setDataSection] = useState('')
  const [errorState, setErrorState] = useState({ section: '', message: '' })
  const errorMessage = errorState.section === section ? errorState.message : ''
  const [loading, setLoading] = useState(true)
  const [reloadCount, setReloadCount] = useState(0)
  useScrollReveal(pageRef, `${section}:${bookingId}:${vehicleId}:${dataSection}`)

  useEffect(() => {
    let active = true

    const request = section === 'overview'
      ? adminReadRequest('/api/admin/overview', accessToken)
      : adminReadRequest(adminSectionRequests[section].path, accessToken)

    request
      .then((result) => {
        if (active) {
          const sectionRequest = adminSectionRequests[section]
          setData(section === 'overview'
            ? result
            : { [sectionRequest.dataKey]: result[sectionRequest.responseKey] })
          setDataSection(section)
          setLoading(false)
        }
      })
      .catch((error) => {
        if (active) {
          setErrorState({
            section,
            message: error instanceof Error ? error.message : 'Could not load dashboard data.',
          })
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [accessToken, reloadCount, section])

  const saveVehicle = (vehicle) => {
    invalidateVehicleCatalog()
    setData((current) => ({
      ...current,
      vehicles: current.vehicles.map((item) => item.id === vehicle.id ? vehicle : item),
    }))
  }

  const addVehicle = (vehicle) => {
    invalidateVehicleCatalog()
    setData((current) => ({ ...current, vehicles: [...current.vehicles, vehicle] }))
  }

  const updateBookingStatus = (id, status) => {
    setData((current) => ({
      ...current,
      bookings: current.bookings.map((booking) => (
        booking.id === id ? { ...booking, status } : booking
      )),
    }))
  }

  const updateInquiryStatus = (id, status) => {
    setData((current) => ({
      ...current,
      inquiries: current.inquiries.map((inquiry) => (
        inquiry.id === id ? { ...inquiry, status } : inquiry
      )),
    }))
  }

  const saveSiteContent = async (content) => {
    const result = await adminRequest('/api/admin/site-content', accessToken, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    })
    setData((current) => ({ ...current, siteContent: result.content }))
    setPublicContent(result.content)
    return result.content
  }

  return (
    <div className="admin-app" ref={pageRef}>
      <AdminNavigation onSignOut={onSignOut} section={section} />
      <div className="admin-main">
        <AdminTopbar email={email} onSignOut={onSignOut} section={section} />
        <main className="admin-content">
          {dataSection !== section && !errorMessage && <p className="admin-empty-state">Loading Neon data…</p>}
          {errorMessage && (
            <div className="admin-load-error" role="alert">
              <p>Could not load dashboard data: {errorMessage}</p>
              <button
                className="button button--primary"
                disabled={loading}
                onClick={() => {
                  setErrorState({ section: '', message: '' })
                  setLoading(true)
                  setReloadCount((count) => count + 1)
                }}
                type="button"
              >
                {loading ? 'Loading…' : 'Try again'}
              </button>
            </div>
          )}
          {dataSection === section && data && section === 'vehicles' && (
            <VehiclesPage
              accessToken={accessToken}
              onCreate={addVehicle}
              onSave={saveVehicle}
              vehicleId={vehicleId}
              vehicles={data.vehicles}
            />
          )}
          {dataSection === section && data && section === 'bookings' && (
            <BookingsPage
              accessToken={accessToken}
              bookingId={bookingId}
              bookings={data.bookings}
              onStatusChange={updateBookingStatus}
            />
          )}
          {dataSection === section && data && section === 'overview' && (
            <OverviewPage
              bookings={data.bookings}
              customers={data.customers}
              inquiries={data.inquiries}
              vehicles={data.vehicles}
            />
          )}
          {dataSection === section && data && section === 'customers' && (
            <CustomersPage customers={data.customers} />
          )}
          {dataSection === section && data && section === 'inquiries' && (
            <InquiriesPage
              accessToken={accessToken}
              inquiries={data.inquiries}
              onStatusChange={updateInquiryStatus}
            />
          )}
          {dataSection === section && data && section === 'content' && (
            <WebsiteContentPage content={data.siteContent} onSave={saveSiteContent} />
          )}
        </main>
      </div>
    </div>
  )
}
