import { useEffect, useRef, useState } from 'react'
import { vehicles } from './data/vehicles'
import { apiRequest } from './data/api'
import { SiteHeader } from './SiteHeader'
import { useScrollReveal } from './useScrollReveal'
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

function BookingSummary({ booking }) {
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
          <dd>Price confirmed after availability review</dd>
        </div>
      </dl>
      <p className="booking-summary__note">Our team will confirm availability and pricing before your journey is confirmed.</p>
    </aside>
  )
}

function BookingFooter() {
  return (
    <footer className="site-footer booking-page__footer">
      <div className="container">
        <a className="brand brand--footer" href="/#home" aria-label="BURDA home">
          <img className="brand__logo" src="/images/burda-logo.png" alt="" />
        </a>
        <p className="footer-motto">Ride safe. Ride BURDA.</p>
        <nav className="footer-navigation" aria-label="Footer navigation">
          <a href="/#home">Home</a>
          <a href="/?page=services">Services</a>
          <a href="/fleet.html">Fleet</a>
          <a href="/about.html">About us</a>
          <a href="/?booking=access">Start your booking</a>
          <a href="/contact.html">Contact</a>
        </nav>
        <p className="copyright">© BURDA Car Rentals &amp; Logistics. All rights reserved.</p>
      </div>
    </footer>
  )
}

function VehicleStep({ booking, onChoose }) {
  return (
    <>
      <div className="container booking-page__intro" data-reveal>
        <p className="eyebrow">YOUR NEXT JOURNEY, SIMPLIFIED</p>
        <h1>Choose your vehicle.</h1>
        <BookingProgress activeStep="vehicle" />
      </div>
      <div className="container booking-page__vehicles">
        <div className="booking-vehicle-grid">
          {vehicles.map((vehicle, index) => (
            <article
              className={`booking-vehicle${booking.vehicle === vehicle.name ? ' is-selected' : ''}`}
              data-reveal
              key={vehicle.name}
              style={{ '--reveal-order': index }}
            >
              <img src={vehicle.image} alt={vehicle.alt} />
              <div className="booking-vehicle__body">
                <p className="eyebrow">{vehicle.category}</p>
                <h2>{vehicle.name}</h2>
                <p className="booking-vehicle__details">{vehicle.details}</p>
                <p className="booking-vehicle__rate">Price confirmed after availability review</p>
                <button
                  className="button button--primary"
                  type="button"
                  onClick={() => onChoose(vehicle.name)}
                >
                  Select vehicle <Arrow diagonal />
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

function PickupStep({ booking, onChange, onNext, onBack }) {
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
                placeholder="Airport or city"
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
        <BookingSummary booking={booking} />
      </div>
    </>
  )
}

function CustomerStep({ booking, onChange, onNext, onBack, error, isSubmitting }) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onNext()
  }

  return (
    <>
      <div className="container booking-page__intro" data-reveal>
        <p className="eyebrow">YOUR NEXT JOURNEY, SIMPLIFIED</p>
        <h1>Make it personal.</h1>
        <BookingProgress activeStep="customer" />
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
                placeholder="Your full name"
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
          <div className="booking-customer-note">
            <h3>Anything else we should know?</h3>
            <p>Add flight details or any specific requirements for your journey.</p>
          </div>
          <p className="booking-form-page__privacy">
            We’ll use your account contact details to respond to this request.
          </p>
          {error && <p className="booking-form-page__error" role="alert">{error}</p>}
        </form>
        <BookingSummary booking={booking} />
        <div className="booking-form-page__actions">
          <button className="button button--primary" disabled={isSubmitting} form="customer-details-form" type="submit">
            {isSubmitting ? 'Sending request...' : 'Send booking request'} <Arrow diagonal />
          </button>
          <button className="booking-page__back" onClick={onBack} type="button">
            ← Back to pickup details
          </button>
        </div>
      </div>
    </>
  )
}

function ConfirmationStep({ booking }) {
  return (
    <div className="container booking-confirmation" data-reveal>
      <p className="eyebrow">REQUEST RECEIVED</p>
      <h1>Thank you,<br />{booking.fullName.split(' ')[0]}.</h1>
      <p className="booking-confirmation__status">
        Your booking request has been received.
      </p>
      <p className="booking-confirmation__description">
        Our team will review availability and contact you with the next steps before your journey is confirmed.
      </p>
      <div className="booking-confirmation__content">
        <BookingSummary booking={booking} />
        <div className="booking-confirmation__steps">
          <p className="eyebrow">REQUEST NUMBER · {booking.bookingId}</p>
          <article data-reveal style={{ '--reveal-order': 0 }}>
            <h2>01&nbsp; Request reviewed</h2>
            <p>We review your dates, route and selected vehicle.</p>
          </article>
          <article data-reveal style={{ '--reveal-order': 1 }}>
            <h2>02&nbsp; Quotation shared</h2>
            <p>We’ll share availability details and a tailored quotation.</p>
          </article>
          <article data-reveal style={{ '--reveal-order': 2 }}>
            <h2>03&nbsp; Journey confirmed</h2>
            <p>Your journey is confirmed once you approve the arrangements.</p>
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
  useScrollReveal(pageRef, step)
  const [submissionError, setSubmissionError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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
    const { name, value } = event.target
    setBooking((current) => ({ ...current, [name]: value }))
  }
  const chooseVehicle = (name) => {
    setBooking((current) => ({ ...current, vehicle: name }))
    onStepChange('pickup', { vehicle: name })
  }
  const submitBooking = async () => {
    setSubmissionError('')
    setIsSubmitting(true)
    try {
      const { booking: savedBooking } = await apiRequest('/bookings', {
        method: 'POST',
        body: {
          ...booking,
          pickupOffsetMinutes: new Date(`${booking.pickupDate}T${booking.pickupTime}`).getTimezoneOffset(),
          returnOffsetMinutes: new Date(`${booking.returnDate}T${booking.returnTime}`).getTimezoneOffset(),
        },
      })
      setBooking((current) => ({ ...current, bookingId: savedBooking.id }))
      onStepChange('confirmation', { bookingId: savedBooking.id })
    } catch (error) {
      if (error.status === 401) {
        window.location.assign('/?booking=access')
        return
      }
      setSubmissionError(error instanceof Error ? error.message : 'Your request could not be sent.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="booking-page" ref={pageRef}>
      <SiteHeader
        active="Booking"
        onBook={(event) => {
          event.preventDefault()
          onStepChange('access')
        }}
      />
      <main className="booking-page__main">
        {step === 'vehicle' && <VehicleStep booking={booking} onChoose={chooseVehicle} />}
        {step === 'pickup' && (
          <PickupStep
            booking={booking}
            onBack={() => onStepChange('vehicle')}
            onChange={updateBooking}
            onNext={() => onStepChange('customer')}
          />
        )}
        {step === 'customer' && (
          <CustomerStep
            booking={booking}
            onBack={() => onStepChange('pickup')}
            onChange={updateBooking}
            onNext={submitBooking}
            error={submissionError}
            isSubmitting={isSubmitting}
          />
        )}
        {step === 'confirmation' && <ConfirmationStep booking={booking} />}
      </main>
      <BookingFooter />
    </div>
  )
}
