import { useEffect, useRef, useState } from 'react'
import { AdminPreview } from './AdminPreview'
import { BookingAccess, BookingAuthCheck } from './AccountFlow'
import { BookingFlow } from './BookingFlow'
import { ServicesPage } from './ServicesPage'
import { SiteHeader } from './SiteHeader'
import { useScrollReveal } from './useScrollReveal'
import { apiRequest } from './data/api'
import { vehicles } from './data/vehicles'
import './App.css'

const services = [
  {
    number: '01',
    title: 'Car rentals',
    description: 'A vehicle that works around your day, your route and your pace.',
  },
  {
    number: '02',
    title: 'Airport transfers',
    description: 'A composed start and a seamless finish to your next journey.',
  },
  {
    number: '03',
    title: 'Corporate & logistics',
    description: 'Considered transport solutions for people, teams and business.',
  },
]

const steps = [
  {
    number: '01',
    title: 'Choose your vehicle',
    description: 'Find the right class of comfort for your journey.',
  },
  {
    number: '02',
    title: 'Make it yours',
    description: 'Add pickup details, dates and any special requests.',
  },
  {
    number: '03',
    title: 'Leave the rest to us',
    description: 'Share your details and send your booking request.',
  },
]

const questions = [
  {
    title: 'How do I request a vehicle?',
    answer:
      'Choose a vehicle, add your journey details and share your contact information. The team can then review your request.',
  },
  {
    title: 'Can I book for a business or group?',
    answer:
      'Yes. Use the corporate travel option and include your route, group size and specific transport needs.',
  },
  {
    title: 'When is my booking confirmed?',
    answer:
      "A request is not a confirmed reservation. Confirmation follows the team's review of availability and your final quotation.",
  },
]

function Brand({ footer = false }) {
  const logo = '/images/burda-logo.png'

  return (
    <a className={`brand${footer ? ' brand--footer' : ''}`} href="#home" aria-label="BURDA home">
      <img className="brand__logo" src={logo} alt="" />
    </a>
  )
}

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function getAppRoute() {
  const search = new URLSearchParams(window.location.search)
  const adminSection = search.get('admin')
  const serviceType = search.get('service')

  if (['overview', 'vehicles', 'bookings'].includes(adminSection)) {
    return {
      type: 'admin',
      section: adminSection,
      bookingId: search.get('id'),
      vehicleId: search.get('vehicle'),
    }
  }

  if (search.get('page') === 'services') return { type: 'services' }

  const bookingStep = search.get('booking')
  if (['vehicle', 'pickup', 'customer', 'confirmation'].includes(bookingStep)) {
    return {
      type: 'booking-auth-check',
      step: bookingStep,
      initialValues: {
        ...(serviceType ? { serviceType } : {}),
        ...(search.get('id') ? { bookingId: search.get('id') } : {}),
      },
    }
  }

  if (bookingStep === 'access') {
    return {
      type: 'booking-access',
      initialValues: serviceType ? { serviceType } : {},
    }
  }

  return { type: 'home' }
}

function App() {
  const [selectedVehicle, setSelectedVehicle] = useState('')
  const [pickupLocation, setPickupLocation] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [returnDate, setReturnDate] = useState('')
  const [dateFields, setDateFields] = useState({ pickup: false, return: false })
  const [route, setRoute] = useState(getAppRoute)
  const pageRef = useRef(null)
  const [bookingDefaults, setBookingDefaults] = useState(
    () => route.type === 'booking' ? route.initialValues : {},
  )

  useScrollReveal(pageRef, route.type)

  useEffect(() => {
    if (route.type !== 'booking-auth-check') return undefined

    let active = true
    apiRequest('/auth/me')
      .then(({ user }) => {
        if (!active) return
        setRoute({
          type: 'booking',
          step: route.step,
          initialValues: {
            ...route.initialValues,
            fullName: `${user.firstName} ${user.lastName}`,
            email: user.email,
            phone: user.phone,
          },
        })
      })
      .catch((error) => {
        if (!active) return
        const accessUrl = new URL(window.location.href)
        accessUrl.searchParams.set('booking', 'access')
        accessUrl.searchParams.delete('id')
        accessUrl.searchParams.delete('page')
        accessUrl.searchParams.delete('admin')
        window.history.replaceState(null, '', accessUrl)
        setRoute({
          type: 'booking-access',
          initialValues: route.initialValues,
          initialMessage: error.status === 401
            ? ''
            : 'We could not verify your account. Please try again.',
        })
      })

    return () => {
      active = false
    }
  }, [route.type, route.step, route.initialValues])

  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = getAppRoute()
      setRoute(nextRoute)
      if (nextRoute.type === 'booking') setBookingDefaults(nextRoute.initialValues)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigateBooking = (step, initialValues = {}) => {
    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.set('booking', step)
    nextUrl.searchParams.delete('page')
    nextUrl.searchParams.delete('admin')
    const nextDefaults = {
      ...(route.type === 'booking' ? bookingDefaults : {}),
      ...initialValues,
    }
    if (nextDefaults.serviceType) nextUrl.searchParams.set('service', nextDefaults.serviceType)
    else nextUrl.searchParams.delete('service')
    if (step === 'confirmation' && nextDefaults.bookingId) {
      nextUrl.searchParams.set('id', nextDefaults.bookingId)
    } else {
      nextUrl.searchParams.delete('id')
    }
    nextUrl.hash = ''
    window.history.pushState({ bookingStep: step }, '', nextUrl)
    setBookingDefaults(nextDefaults)
    setRoute(
      step === 'access'
        ? { type: 'booking-access', initialValues: nextDefaults }
        : { type: 'booking', step, initialValues: nextDefaults },
    )
    window.scrollTo(0, 0)
  }

  const handleBookingLink = (event) => {
    event.preventDefault()
    navigateBooking('access')
  }

  const handleSearch = (event) => {
    event.preventDefault()
    navigateBooking('access', {
      vehicle: selectedVehicle,
      pickupLocation,
      returnLocation: pickupLocation,
      pickupDate,
      returnDate,
    })
  }

  const selectVehicle = (name) => {
    setSelectedVehicle(name)
    navigateBooking('access', { vehicle: name })
  }

  if (route.type === 'booking') {
    return (
      <BookingFlow
        initialValues={route.initialValues}
        onStepChange={navigateBooking}
        step={route.step}
      />
    )
  }

  if (route.type === 'booking-access') {
    return (
      <BookingAccess
        initialMessage={route.initialMessage}
        serviceType={route.initialValues.serviceType}
      />
    )
  }

  if (route.type === 'booking-auth-check') {
    return <BookingAuthCheck />
  }

  if (route.type === 'services') return <ServicesPage />
  if (route.type === 'admin') {
    return (
      <AdminPreview
        bookingId={route.bookingId}
        section={route.section}
        vehicleId={route.vehicleId}
      />
    )
  }

  return (
    <>
      <SiteHeader active="Home" onBook={handleBookingLink} />

      <main ref={pageRef}>
        <section className="hero" id="home">
          <div className="hero__art" aria-hidden="true">
            <img className="hero__image" src="/images/cinematic-executive-sedan.png" alt="" />
            <img className="hero__shadow" src="/images/cinematic-shadow-blend.png" alt="" />
          </div>
          <div className="container hero__inner">
            <div className="hero__copy">
              <p className="eyebrow">BURDA CAR RENTALS &amp; LOGISTICS</p>
              <h1>
                The road ahead.
                <span>Redefined.</span>
              </h1>
              <p className="hero__description">
                Exceptional cars. Seamless journeys. A new standard of moving with confidence.
              </p>
              <div className="hero__actions">
                <a className="button button--primary" href="/?booking=access" onClick={handleBookingLink}>
                  Book your ride <Arrow diagonal />
                </a>
                <a className="text-link" href="/fleet.html">
                  Explore the fleet <Arrow />
                </a>
              </div>
              <p className="hero__signature">RIDE SAFE. RIDE BURDA.</p>
            </div>
          </div>
        </section>

        <section className="booking-strip" id="booking" aria-label="Start a booking request">
          <div className="container">
            <form className="booking-form" onSubmit={handleSearch}>
              <label className="booking-field">
                <span>Pickup location</span>
                <input
                  type="text"
                  placeholder="Enter city or airport"
                  aria-label="Pickup location"
                  value={pickupLocation}
                  onChange={(event) => setPickupLocation(event.target.value)}
                />
              </label>
              <label className="booking-field">
                <span>Pickup date</span>
                <input
                  type={dateFields.pickup ? 'date' : 'text'}
                  placeholder="Choose pickup date"
                  value={pickupDate}
                  aria-label="Pickup date"
                  onFocus={() => setDateFields((current) => ({ ...current, pickup: true }))}
                  onBlur={() => {
                    if (!pickupDate) setDateFields((current) => ({ ...current, pickup: false }))
                  }}
                  onChange={(event) => setPickupDate(event.target.value)}
                />
              </label>
              <label className="booking-field">
                <span>Return date</span>
                <input
                  type={dateFields.return ? 'date' : 'text'}
                  placeholder="Choose return date"
                  value={returnDate}
                  aria-label="Return date"
                  onFocus={() => setDateFields((current) => ({ ...current, return: true }))}
                  onBlur={() => {
                    if (!returnDate) setDateFields((current) => ({ ...current, return: false }))
                  }}
                  onChange={(event) => setReturnDate(event.target.value)}
                />
              </label>
              <button className="button button--primary booking-submit" type="submit">
                Find your vehicle <Arrow diagonal />
              </button>
            </form>
          </div>
        </section>

        <div className="trust-strip">
          <div className="container trust-strip__inner">
            <p><span>01</span> Thoughtfully selected vehicles</p>
            <p><span>02</span> Flexible journeys</p>
            <p><span>03</span> People-first service</p>
          </div>
        </div>

        <section className="section fleet-section" id="fleet">
          <div className="container">
            <div className="section-heading" data-reveal>
              <p className="eyebrow">THE FLEET</p>
              <h2>Presence. In every arrival.</h2>
              <p className="section-intro">
                From a business meeting to a weekend escape, find the vehicle that fits your journey.
              </p>
            </div>
            <div className="vehicle-grid">
              {vehicles.map((vehicle, index) => (
                <article className="vehicle-card" data-reveal key={vehicle.name} style={{ '--reveal-order': index }}>
                  <img className="vehicle-card__image" src={vehicle.image} alt={vehicle.alt} />
                  <div className="vehicle-card__body">
                    <p className="eyebrow">{vehicle.category}</p>
                    <h3>{vehicle.name}</h3>
                    <p className="vehicle-card__details">{vehicle.details}</p>
                    <p className="vehicle-card__note">{vehicle.rate} · sample rate</p>
                    <button
                      className="button button--primary button--small"
                      type="button"
                      aria-pressed={selectedVehicle === vehicle.name}
                      onClick={() => selectVehicle(vehicle.name)}
                    >
                      {selectedVehicle === vehicle.name ? 'Selected' : 'Select vehicle'}
                      <Arrow diagonal />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <a className="text-link text-link--orange fleet-link" href="/fleet.html">
              Discover the full fleet <Arrow />
            </a>
          </div>
        </section>

        <section className="section services-section" id="services">
          <div className="container" data-reveal>
            <p className="eyebrow">MORE THAN A RENTAL</p>
            <h2>Your plans. Our drive.</h2>
            <div className="service-grid">
              {services.map((service, index) => (
                <article className="service-card" key={service.number} style={{ '--reveal-order': index }}>
                  <span className="service-card__number">{service.number}</span>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <a href="/?page=services">
                    Explore service <Arrow diagonal />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section steps-section">
          <div className="container" data-reveal>
            <p className="eyebrow">LESS EFFORT. MORE OPEN ROAD.</p>
            <h2>Three steps. One exceptional journey.</h2>
            <div className="steps-grid">
              {steps.map((step) => (
                <article className="step-card" key={step.number}>
                  <span className="step-card__number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section difference-section" id="about">
          <div className="container difference-layout" data-reveal>
            <img
              className="difference-image"
              src="/images/feature-suv.jpg"
              alt="Black SUV ready for a comfortable journey"
            />
            <div className="difference-copy">
              <p className="eyebrow">THE BURDA DIFFERENCE</p>
              <h2>Luxury is how<br />you feel along the way.</h2>
              <p>
                A considered fleet. Clear communication. Attention to the details that turn a transfer into a better journey.
              </p>
              <ul>
                <li>Care before every journey</li>
                <li>Comfort without complication</li>
                <li>A real team behind your ride</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section closing-section">
          <div className="container" data-reveal>
            <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
            <h2>Ride safe.<br />Ride BURDA.</h2>
            <p>Wherever life takes you next, arrive on your own terms.</p>
            <a className="button button--primary" href="/?booking=access" onClick={handleBookingLink}>
              Start your booking <Arrow diagonal />
            </a>
          </div>
        </section>

        <section className="section faq-section" id="contact">
          <div className="container" data-reveal>
            <p className="eyebrow">BEFORE YOU SET OFF</p>
            <h2>A few things worth knowing.</h2>
            <div className="faq-list">
              {questions.map((question) => (
                <details className="faq-item" key={question.title}>
                  <summary>{question.title}</summary>
                  <p>{question.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <Brand footer />
          <p className="footer-motto">Ride safe. Ride BURDA.</p>
          <nav className="footer-navigation" aria-label="Footer navigation">
            <a href="/#home">Home</a>
            <a href="/?page=services">Services</a>
            <a href="/fleet.html">Fleet</a>
            <a href="/about.html">About us</a>
            <a href="/?booking=access" onClick={handleBookingLink}>Start your booking</a>
            <a href="/contact.html">Contact</a>
            <a href="/?admin=overview">Operations preview · demo</a>
          </nav>
          <p className="copyright">© BURDA Car Rentals &amp; Logistics. All rights reserved.</p>
        </div>
      </footer>
    </>
  )
}

export default App
