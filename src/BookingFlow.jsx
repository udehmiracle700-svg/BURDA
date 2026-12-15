import { useEffect, useRef, useState } from 'react'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteChrome'
import { useScrollReveal } from './useScrollReveal'
import { useVehicleCatalog } from './useVehicleCatalog'
import { apiRequest } from './data/api'
import './BookingFlow.css'

const steps = [
  { id: 'vehicle', label: 'Vehicle' },
  { id: 'pickup', label: 'Pickup & return' },
  { id: 'customer', label: 'Your details' },
]

const localToday = new Date()
localToday.setMinutes(localToday.getMinutes() - localToday.getTimezoneOffset())
const today = localToday.toISOString().slice(0, 10)

const initialBooking = {
  vehicle: '',
  pickupLocation: '',
  returnLocation: '',
  pickupDate: '',
  pickupTime: '',
  returnDate: '',
  returnTime: '',
  serviceType: 'Car rental',
  passengers: '1 passenger',
  specialRequests: '',
  fullName: '',
  email: '',
  phone: '',
  bookingFor: 'Myself',
  companyName: '',
  bookingId: '',
  privacyConsent: false,
}

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function BookingProgress({ activeStep }) {
  const activeIndex = steps.findIndex((step) => step.id === activeStep)

  return (
    <nav className="booking-progress" aria-label="Booking steps">
      {steps.map((step, index) => (
        <span
          className={`booking-progress__step${index === activeIndex ? ' is-active' : ''}`}
          aria-current={index === activeIndex ? 'step' : undefined}
          key={step.id}
        >
          <span className="booking-progress__number">
            {index < activeIndex ? '✓' : `0${index + 1}`}
          </span>
          {step.label}
        </span>
      ))}
    </nav>
  )
}

function BookingSummary({ booking, vehicles }) {
  const selectedVehicle = vehicles.find((vehicle) => vehicle.name === booking.vehicle)
  const formatDate = (value) => {
    if (!value) return 'Not set'

    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(`${value}T00:00:00`))
  }
  const locationAndTime = (location, date, time) =>
    [location || 'Not set', date && formatDate(date), time].filter(Boolean).join(' · ')

  return (
    <aside className="booking-summary" aria-label="Journey summary">
      <p className="eyebrow">YOUR JOURNEY</p>
      <h2>{selectedVehicle?.name || 'Choose a vehicle'}</h2>
      <dl>
        <div>
          <dt>SERVICE</dt>
          <dd>{booking.serviceType}</dd>
        </div>
        <div>
          <dt>PICKUP</dt>
          <dd>{locationAndTime(booking.pickupLocation, booking.pickupDate, booking.pickupTime)}</dd>
        </div>
        <div>
          <dt>RETURN</dt>
          <dd>{locationAndTime(booking.returnLocation, booking.returnDate, booking.returnTime)}</dd>
        </div>
        <div>
          <dt>QUOTATION</dt>
          <dd>
            {selectedVehicle ? `${selectedVehicle.rate} · ` : ''}
            Final price follows availability review
          </dd>
        </div>
      </dl>
      <p className="booking-summary__note">
        No payment is collected when you submit a request. The BURDA team will confirm availability.
      </p>
    </aside>
  )
}

function VehicleStep({ booking, onChoose, vehicles, catalogError, catalogLoading }) {
  return (
    <>
      <div className="container booking-page__intro" data-reveal>
        <p className="eyebrow">YOUR NEXT JOURNEY, SIMPLIFIED</p>
        <h1>Choose your vehicle.</h1>
        <BookingProgress activeStep="vehicle" />
        <p className="booking-page__disclaimer">
          Choose a vehicle to start your request. Availability and final pricing are confirmed by the BURDA team.
        </p>
      </div>
      {catalogError && (
        <p className="container booking-page__error" role="status">
          The live fleet could not be loaded: {catalogError}
        </p>
      )}
      {catalogLoading && (
        <p className="container booking-page__error" role="status">Loading the current fleet…</p>
      )}
      {!catalogLoading && !catalogError && vehicles.length === 0 && (
        <p className="container booking-page__error" role="status">No vehicles are currently available to request.</p>
      )}
      <div className="container booking-page__vehicles">
        <div className="booking-vehicle-grid">
          {vehicles.map((vehicle, index) => (
            <article
              className={`booking-vehicle${booking.vehicle === vehicle.name ? ' is-selected' : ''}`}
              data-reveal
              key={vehicle.id}
              style={{ '--reveal-order': index }}
            >
              <img src={vehicle.image} alt={vehicle.alt} />
              <div className="booking-vehicle__body">
                <p className="eyebrow">{vehicle.category}</p>
                <h2>{vehicle.name}</h2>
                <p className="booking-vehicle__details">{vehicle.details}</p>
                <p className="booking-vehicle__rate">{vehicle.rate}</p>
                <p className="booking-vehicle__availability">{vehicle.availability}</p>
                <button
                  className="button button--primary"
                  type="button"
                  disabled={
                    vehicle.availability !== 'Available' || catalogLoading || Boolean(catalogError)
                  }
                  onClick={() => onChoose(vehicle.name)}
                >
                  {catalogLoading
                    ? 'Checking availability…'
                    : catalogError
                      ? 'Availability unavailable'
                      : vehicle.availability !== 'Available' ? 'Currently unavailable' : 'Select vehicle'}
                  {vehicle.availability === 'Available' && <Arrow diagonal />}
                </button>
              </div>
            </article>
          ))}
        </div>
        <a className="booking-page__tailor" data-reveal href="/contact.html#contact">
          Need something tailored? Contact the BURDA team <Arrow />
        </a>
      </div>
    </>
  )
}

function PickupStep({ booking, onChange, onNext, onBack, vehicles }) {
  const [dateError, setDateError] = useState('')
  const maxPassengers = vehicles.find((vehicle) => vehicle.name === booking.vehicle)?.maxPassengers ?? 7

  const handleSubmit = (event) => {
    event.preventDefault()
    const pickup = new Date(`${booking.pickupDate}T${booking.pickupTime}`)
    const returned = new Date(`${booking.returnDate}T${booking.returnTime}`)

    if (returned <= pickup) {
      setDateError('Return time must be after pickup time.')
      return
    }

    setDateError('')
    onNext()
  }

  return (
    <>
      <div className="container booking-page__intro" data-reveal>
        <p className="eyebrow">YOUR NEXT JOURNEY, SIMPLIFIED</p>
        <h1>Set the journey details.</h1>
        <BookingProgress activeStep="pickup" />
        <p className="booking-page__disclaimer">
          Availability and final pricing are confirmed by the BURDA team.
        </p>
      </div>
      <div className="container booking-page__layout" data-reveal>
        <form className="booking-form-page" onSubmit={handleSubmit}>
          <h2>Where are we taking you?</h2>
          <div className="booking-fields-grid">
            <label className="booking-form-page__field">
              <span>Pickup location *</span>
              <input
                autoComplete="street-address"
                name="pickupLocation"
                onChange={onChange}
                placeholder="City airport"
                required
                value={booking.pickupLocation}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Return location *</span>
              <input
                name="returnLocation"
                onChange={onChange}
                placeholder="Same as pickup"
                required
                value={booking.returnLocation}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Pickup date *</span>
              <input
                min={today}
                name="pickupDate"
                onChange={onChange}
                required
                type="date"
                value={booking.pickupDate}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Pickup time *</span>
              <input
                name="pickupTime"
                onChange={onChange}
                required
                type="time"
                value={booking.pickupTime}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Return date *</span>
              <input
                min={booking.pickupDate || today}
                name="returnDate"
                onChange={onChange}
                required
                type="date"
                value={booking.returnDate}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Return time *</span>
              <input
                name="returnTime"
                onChange={onChange}
                required
                type="time"
                value={booking.returnTime}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Service type</span>
              <select name="serviceType" onChange={onChange} value={booking.serviceType}>
                <option>Car rental</option>
                <option>Airport transfer</option>
                <option>Chauffeur service</option>
                <option>Corporate travel</option>
                <option>Events &amp; group travel</option>
                <option>Logistics solutions</option>
              </select>
            </label>
            <label className="booking-form-page__field">
              <span>Passengers</span>
              <select name="passengers" onChange={onChange} value={booking.passengers}>
                {Array.from({ length: maxPassengers }, (_, index) => {
                  const count = index + 1
                  return <option key={count}>{count} {count === 1 ? 'passenger' : 'passengers'}</option>
                })}
              </select>
            </label>
          </div>
          <label className="booking-form-page__field booking-form-page__field--full">
            <span>Special requests</span>
            <input
              name="specialRequests"
              onChange={onChange}
              placeholder="Child seat, accessibility or route details"
              value={booking.specialRequests}
            />
          </label>
          {dateError && <p className="booking-form-page__error" role="alert">{dateError}</p>}
          <div className="booking-form-page__actions">
            <button className="button button--primary" type="submit">
              Continue to your details <Arrow />
            </button>
            <button className="booking-page__back" onClick={onBack} type="button">
              ← Back to vehicles
            </button>
          </div>
        </form>
        <BookingSummary booking={booking} vehicles={vehicles} />
      </div>
    </>
  )
}

function CustomerStep({ booking, onChange, onNext, onBack, vehicles }) {
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setSubmitError('')
    try {
      await onNext()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Your request could not be submitted.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="container booking-page__intro" data-reveal>
        <p className="eyebrow">YOUR NEXT JOURNEY, SIMPLIFIED</p>
        <h1>Make it personal.</h1>
        <BookingProgress activeStep="customer" />
        <p className="booking-page__disclaimer">
          Your details are used only to review this booking request.
        </p>
      </div>
      <div className="container booking-page__layout booking-page__layout--customer" data-reveal>
        <form className="booking-form-page" id="customer-details-form" onSubmit={handleSubmit}>
          <h2>Who’s making the journey?</h2>
          <div className="booking-fields-grid">
            <label className="booking-form-page__field">
              <span>Full name *</span>
              <input
                autoComplete="name"
                name="fullName"
                onChange={onChange}
                placeholder="Enter your full name"
                required
                readOnly
                value={booking.fullName}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Email address *</span>
              <input
                autoComplete="email"
                name="email"
                onChange={onChange}
                placeholder="alex@example.com"
                required
                readOnly
                type="email"
                value={booking.email}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Phone number *</span>
              <input
                autoComplete="tel"
                name="phone"
                onChange={onChange}
                placeholder="Add your country code and number"
                required
                readOnly
                type="tel"
                value={booking.phone}
              />
            </label>
            <label className="booking-form-page__field">
              <span>Booking for</span>
              <select name="bookingFor" onChange={onChange} value={booking.bookingFor}>
                <option>Myself</option>
                <option>Someone else</option>
                <option>A business</option>
              </select>
            </label>
            <label className="booking-form-page__field booking-form-page__field--full">
              <span>Company name (optional)</span>
              <input
                autoComplete="organization"
                name="companyName"
                onChange={onChange}
                placeholder="Your organisation"
                value={booking.companyName}
              />
            </label>
          </div>
          <div className="booking-request-note">
            <h3>What happens next?</h3>
            <p>The BURDA team will review availability and contact you about the final quotation.</p>
          </div>
          <label className="booking-form-page__privacy">
            <input
              checked={booking.privacyConsent}
              name="privacyConsent"
              onChange={onChange}
              required
              type="checkbox"
            />
            I agree to have my details stored so BURDA can review this booking request.
          </label>
          {submitError && <p className="booking-form-page__error" role="alert">{submitError}</p>}
        </form>
        <BookingSummary booking={booking} vehicles={vehicles} />
        <div className="booking-form-page__actions">
          <button className="button button--primary" disabled={submitting} form="customer-details-form" type="submit">
            {submitting ? 'Submitting…' : 'Send booking request'} <Arrow diagonal />
          </button>
          <button className="booking-page__back" onClick={onBack} type="button">
            ← Back to pickup details
          </button>
        </div>
      </div>
    </>
  )
}

function ConfirmationStep({ booking, vehicles, error }) {
  return (
    <div className="container booking-confirmation" data-reveal>
      <p className="eyebrow">BOOKING REQUEST RECEIVED</p>
      <h1>Your next journey<br />starts here.</h1>
      <p className="booking-confirmation__status">
        {booking.bookingId
            ? `Your request ${booking.bookingId} has been saved for the BURDA team to review.`
          : 'This booking reference is missing. Please return to the booking form and submit your request again.'}
      </p>
      <p className="booking-confirmation__description">
        This is a request, not a confirmed reservation. The team will review availability and share a final quotation before your journey is confirmed.
      </p>
      {error && <p className="booking-form-page__error" role="alert">{error}</p>}
      <div className="booking-confirmation__content">
        <BookingSummary booking={booking} vehicles={vehicles} />
        <div className="booking-confirmation__steps">
          <p className="eyebrow">REQUEST REFERENCE · {booking.bookingId}</p>
          <article data-reveal style={{ '--reveal-order': 0 }}>
            <h2>01&nbsp; Request reviewed</h2>
            <p>The team checks your dates, route and selected vehicle.</p>
          </article>
          <article data-reveal style={{ '--reveal-order': 1 }}>
            <h2>02&nbsp; Quotation shared</h2>
            <p>You receive availability details and a tailored quotation.</p>
          </article>
          <article data-reveal style={{ '--reveal-order': 2 }}>
            <h2>03&nbsp; Journey confirmed</h2>
            <p>Final arrangements are agreed with you directly.</p>
          </article>
          <a className="button button--primary" href="/fleet.html">
            Explore more journeys <Arrow diagonal />
          </a>
          <a className="booking-page__back" href="/#home">Return to Home <Arrow /></a>
        </div>
      </div>
    </div>
  )
}

export function BookingFlow({ step, initialValues, onStepChange }) {
  const [booking, setBooking] = useState(() => ({ ...initialBooking, ...initialValues }))
  const pageRef = useRef(null)
  const { vehicles, error: catalogError, loading: catalogLoading } = useVehicleCatalog()
  const [submissionError, setSubmissionError] = useState('')
  useScrollReveal(pageRef, step)

  useEffect(() => {
    if (step !== 'confirmation' || !booking.bookingId) return undefined

    let active = true
    apiRequest(`/bookings/${encodeURIComponent(booking.bookingId)}`)
      .then(({ booking: savedBooking }) => {
        if (active) setBooking((current) => ({ ...current, ...savedBooking }))
      })
      .catch((error) => {
        if (active) {
          setSubmissionError(error instanceof Error ? error.message : 'The booking request could not be loaded.')
        }
      })

    return () => {
      active = false
    }
  }, [step, booking.bookingId])

  const updateBooking = (event) => {
    const { checked, name, type, value } = event.target
    setBooking((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }
  const chooseVehicle = (name) => {
    const updatedBooking = { ...booking, vehicle: name }
    setBooking(updatedBooking)
    onStepChange('pickup', updatedBooking)
  }

  const submitBooking = async () => {
    try {
      const { booking: savedBooking } = await apiRequest('/bookings', {
        method: 'POST',
        body: {
          ...booking,
          pickupOffsetMinutes: new Date(`${booking.pickupDate}T${booking.pickupTime}`).getTimezoneOffset(),
          returnOffsetMinutes: new Date(`${booking.returnDate}T${booking.returnTime}`).getTimezoneOffset(),
        },
      })
      if (!savedBooking?.id) throw new Error('The server did not return a booking reference.')

      setBooking((current) => ({ ...current, bookingId: savedBooking.id }))
      onStepChange('confirmation', { bookingId: savedBooking.id })
    } catch (error) {
      if (error.status === 401) {
        onStepChange('access', booking)
        return
      }
      throw error
    }
  }

  return (
    <div className="booking-page" ref={pageRef}>
      <SiteHeader
        active="Booking"
        onBook={(event) => {
          event.preventDefault()
          onStepChange('access', booking)
        }}
      />
      <main className="booking-page__main">
        {step === 'vehicle' && (
          <VehicleStep
            booking={booking}
            catalogError={catalogError}
            catalogLoading={catalogLoading}
            onChoose={chooseVehicle}
            vehicles={vehicles}
          />
        )}
        {step === 'pickup' && (
          <PickupStep
            booking={booking}
            onBack={() => onStepChange('vehicle', booking)}
            onChange={updateBooking}
            onNext={() => onStepChange('customer', booking)}
            vehicles={vehicles}
          />
        )}
        {step === 'customer' && (
          <CustomerStep
            booking={booking}
            onBack={() => onStepChange('pickup', booking)}
            onChange={updateBooking}
            onNext={submitBooking}
            vehicles={vehicles}
          />
        )}
        {step === 'confirmation' && (
          <ConfirmationStep booking={booking} error={submissionError} vehicles={vehicles} />
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
