import { useRef, useState } from 'react'
import { demoBookings, demoVehicleStatuses } from './data/adminDemo'
import { vehicles } from './data/vehicles'
import { useScrollReveal } from './useScrollReveal'
import './AdminPreview.css'

const navigation = [
  { id: 'overview', label: 'Overview', symbol: '◫' },
  { id: 'vehicles', label: 'Vehicles', symbol: '▰' },
  { id: 'bookings', label: 'Bookings', symbol: '▤' },
]

function routeFor(section, extras = {}) {
  const search = new URLSearchParams({ admin: section, ...extras })
  return `/?${search.toString()}`
}

function DemoNotice() {
  return (
    <aside className="admin-demo-notice" data-reveal>
      <span className="admin-demo-notice__mark" aria-hidden="true">i</span>
      <p><strong>Design preview.</strong> Sample data only — no live backend is connected. Changes made here are not saved or sent.</p>
    </aside>
  )
}

function AdminNavigation({ section }) {
  return (
    <>
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/?admin=overview" aria-label="BURDA operations preview">
          <img src="/images/burda-logo.png" alt="" />
        </a>
        <p className="admin-sidebar__label">OPERATIONS STUDIO</p>
        <nav className="admin-sidebar__nav" aria-label="Admin preview navigation">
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
        <p className="admin-sidebar__footnote">DEMO DATA<br />Backend not connected</p>
      </aside>
      <div className="admin-mobile-navigation">
        <p className="admin-mobile-navigation__brand">BURDA <span>/ OPERATIONS</span></p>
        <nav aria-label="Admin preview navigation">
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
      </div>
    </>
  )
}

function AdminTopbar({ section }) {
  const activeSection = navigation.find((item) => item.id === section)?.label ?? 'Overview'

  return (
    <header className="admin-topbar">
      <p><span>Operations</span><span aria-hidden="true">/</span>{activeSection}</p>
      <span className="admin-topbar__badge"><span /> Demo workspace</span>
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

function BookingRows({ statuses = {}, compact = false, selectedId }) {
  const rows = compact ? demoBookings.slice(0, 3) : demoBookings
  return (
    <div className={`admin-booking-list${compact ? ' admin-booking-list--compact' : ''}`}>
      {!compact && (
        <div className="admin-booking-list__head" aria-hidden="true">
          <span>REQUEST</span><span>VEHICLE &amp; ROUTE</span><span>DATES</span><span>STATUS</span><span>VALUE</span><span />
        </div>
      )}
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
          <span className="admin-booking-row__status"><StatusBadge status={statuses[booking.id] || booking.status} /></span>
          <span className="admin-booking-row__value">{booking.total}<small> · {booking.duration}</small></span>
          <span className="admin-booking-row__action" aria-hidden="true">Review →</span>
        </a>
      ))}
    </div>
  )
}

function OverviewPage() {
  const metrics = [
    { label: 'Vehicles in fleet', value: '3' },
    { label: 'Ready to book', value: '2' },
    { label: 'Pending requests', value: '1' },
    { label: 'Total bookings', value: '3' },
  ]

  return (
    <>
      <PageHeading
        eyebrow="OPERATIONS AT A GLANCE"
        title="Your day. In motion."
        description="Admin preview · Demo workspace"
      />
      <DemoNotice />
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
            <p className="eyebrow">SAMPLE DATA</p>
            <h2>Recent bookings</h2>
          </div>
          <a href={routeFor('bookings')}>View all <span aria-hidden="true">↗</span></a>
        </div>
        <BookingRows compact />
      </section>
      <div className="admin-overview-bottom">
        <section className="admin-readiness" data-reveal>
          <p className="eyebrow">FLEET READINESS</p>
          <h2>Fleet readiness</h2>
          <dl>
            {vehicles.map((vehicle) => (
              <div key={vehicle.name}>
                <dt>{vehicle.name}</dt>
                <dd>{demoVehicleStatuses[vehicle.name]}</dd>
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
          <p>Production setup required: secure sign-in, managed storage and booking notifications.</p>
        </section>
      </div>
    </>
  )
}

function VehicleCard({ vehicle, status, selected, preview, index }) {
  const name = preview?.name || vehicle.name
  const rate = preview?.rate ? `$${preview.rate} / day` : vehicle.rate
  const displayedStatus = preview?.availability || status

  return (
    <a
      className={`admin-vehicle-card${selected ? ' is-selected' : ''}`}
      data-reveal
      href={routeFor('vehicles', { vehicle: vehicle.name })}
      aria-current={selected ? 'true' : undefined}
      style={{ '--reveal-order': index }}
    >
      <img src={vehicle.image} alt="" />
      <span className="admin-vehicle-card__body">
        <span className="admin-vehicle-card__top">
          <strong>{name}</strong>
        </span>
        <span className="admin-vehicle-card__rate">{rate} <small>sample rate</small></span>
        <StatusBadge status={displayedStatus} />
        <span className="admin-vehicle-card__edit">Edit details →</span>
      </span>
    </a>
  )
}

function VehiclesPage({ vehicleId }) {
  const [changed, setChanged] = useState(false)
  const [previewVehicle, setPreviewVehicle] = useState(null)
  const selectedVehicle = vehicles.find((vehicle) => vehicle.name === vehicleId) || vehicles[0]
  const originalStatus = demoVehicleStatuses[selectedVehicle.name] || 'Available'
  const originalRate = selectedVehicle.rate.match(/\d+/)?.[0] || '150'
  const categories = {
    'EXECUTIVE CLASS': 'Executive class',
    'SUV COLLECTION': 'SUV collection',
    'GROUP TRAVEL': 'Group travel',
  }
  const [values, setValues] = useState(() => ({
    name: selectedVehicle.name,
    category: categories[selectedVehicle.category] || selectedVehicle.category,
    rate: Number(originalRate).toFixed(2),
    availability: originalStatus,
    capacity: String(selectedVehicle.maxPassengers),
  }))

  const updateValue = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setChanged(false)
  }
  const handleSubmit = (event) => {
    event.preventDefault()
    setPreviewVehicle(values)
    setChanged(true)
  }

  return (
    <>
      <PageHeading
        className="admin-page-heading--vehicles"
        eyebrow="OPERATIONS AT A GLANCE"
        title="The fleet, at your fingertips."
        mobileTitle="Your fleet. Under control."
      />
      <DemoNotice />
      <div className="admin-vehicle-section-heading" data-reveal>
        <h2>Your vehicles</h2>
        <p>Select a vehicle to update its rate and availability.</p>
      </div>
      <div className="admin-vehicles-layout">
        <section className="admin-panel admin-inventory" data-reveal>
          <div className="admin-panel__heading">
            <div>
              <p className="eyebrow">FLEET OVERVIEW</p>
              <h2>All vehicles <span>03</span></h2>
            </div>
            <span className="admin-small-note">Sample inventory</span>
          </div>
          <div className="admin-vehicle-list">
            {vehicles.map((vehicle, index) => (
              <VehicleCard
                key={vehicle.name}
                selected={vehicle.name === selectedVehicle.name}
                status={demoVehicleStatuses[vehicle.name] || 'Available'}
                preview={vehicle.name === selectedVehicle.name ? previewVehicle : null}
                index={index}
                vehicle={vehicle}
              />
            ))}
          </div>
        </section>
        <section className="admin-panel admin-vehicle-editor" data-reveal id="vehicle-editor">
          <div className="admin-panel__heading">
            <div>
              <p className="eyebrow">SAMPLE VEHICLE</p>
              <h2>Edit vehicle</h2>
            </div>
          </div>
          <form onSubmit={handleSubmit}>
            <label>
              Vehicle name
              <input name="name" onChange={updateValue} required value={values.name} />
            </label>
            <label className="admin-vehicle-editor__category">
              Category
              <input name="category" onChange={updateValue} required value={values.category} />
            </label>
            <label>
              Daily rate · USD
              <input min="1" name="rate" onChange={updateValue} required step="0.01" type="number" value={values.rate} />
            </label>
            <label>
              Availability
              <select name="availability" onChange={updateValue} value={values.availability}>
                <option>Available</option>
                <option>Reserved</option>
                <option>Maintenance</option>
              </select>
            </label>
            <label>
              Passenger capacity
              <input min="1" max="12" name="capacity" onChange={updateValue} required type="number" value={values.capacity} />
            </label>
            {changed && <p className="admin-form-success" role="status">Sample changes applied to this preview only.</p>}
            <button className="button button--primary" type="submit">Save vehicle changes <span aria-hidden="true">↗</span></button>
            <p className="admin-form-note">Preview only · Changes are not stored on a server.</p>
          </form>
        </section>
      </div>
    </>
  )
}

function BookingsPage({ bookingId }) {
  const selectedBooking = demoBookings.find((booking) => booking.id === bookingId) || demoBookings[0]
  const [statuses, setStatuses] = useState(() => Object.fromEntries(
    demoBookings.map((booking) => [booking.id, booking.status]),
  ))
  const [confirmed, setConfirmed] = useState(false)
  const status = statuses[selectedBooking.id] || selectedBooking.status

  const confirmSample = () => {
    setStatuses((current) => ({ ...current, [selectedBooking.id]: 'Confirmed' }))
    setConfirmed(true)
  }

  return (
    <>
      <PageHeading
        eyebrow="OPERATIONS AT A GLANCE"
        title="Every request. In view."
      />
      <DemoNotice />
      <div className="admin-bookings-layout">
        <section className="admin-panel admin-bookings-panel" data-reveal>
          <div className="admin-panel__heading">
            <div>
              <h2>Recent bookings</h2>
              <p className="eyebrow">SAMPLE DATA</p>
            </div>
            <span className="admin-small-note">03 total</span>
          </div>
          <BookingRows selectedId={selectedBooking.id} statuses={statuses} />
        </section>
        <section className="admin-panel admin-selected-booking" data-reveal>
          <div className="admin-selected-booking__details">
            <div className="admin-panel__heading">
              <div>
                <p className="eyebrow">SELECTED REQUEST · {selectedBooking.id}</p>
                <h2>{selectedBooking.customer} · sample customer</h2>
              </div>
            </div>
            <div className="admin-booking-details">
              <div><span>CUSTOMER</span><strong>{selectedBooking.email}</strong></div>
              <div><span>JOURNEY</span><strong>{selectedBooking.vehicle} · {selectedBooking.detailRoute}</strong></div>
              <div><span>DATES</span><strong>{selectedBooking.detailDates}</strong></div>
              <div><span>SAMPLE TOTAL</span><strong>{selectedBooking.total} · {selectedBooking.duration} × {selectedBooking.dailyRate}</strong></div>
            </div>
          </div>
          <div className="admin-selected-booking__actions">
            <StatusBadge status={status} />
            <button
              className="button button--primary"
              disabled={status === 'Confirmed'}
              onClick={confirmSample}
              type="button"
            >
              {status === 'Confirmed' ? 'Sample request confirmed' : 'Confirm sample request'}
              <span aria-hidden="true">↗</span>
            </button>
            <p>Preview action only. No customer notification is sent and no live reservation is created.</p>
            {confirmed && (
              <p className="admin-form-success" role="status">
                Demo preview only — no customer notification was sent and no live reservation was created.
              </p>
            )}
          </div>
        </section>
      </div>
    </>
  )
}

export function AdminPreview({ section, bookingId, vehicleId }) {
  const pageRef = useRef(null)
  useScrollReveal(pageRef, `${section}:${bookingId}:${vehicleId}`)

  return (
    <div className="admin-app" ref={pageRef}>
      <AdminNavigation section={section} />
      <div className="admin-main">
        <AdminTopbar section={section} />
        <main className="admin-content">
          {section === 'vehicles' && <VehiclesPage vehicleId={vehicleId} />}
          {section === 'bookings' && <BookingsPage bookingId={bookingId} />}
          {section === 'overview' && <OverviewPage />}
        </main>
      </div>
    </div>
  )
}
