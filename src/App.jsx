import { useEffect, useRef, useState } from 'react'
import { BookingAccess, BookingAuthCheck } from './AccountFlow'
import { AdminPasswordResetPage, AdminPasswordSetupPage, AdminPortal } from './AdminPortal'
import { BookingFlow } from './BookingFlow'
import { ContentText } from './ContentText'
import { apiRequest } from './data/api'
import { isSupabasePasswordSetupCallback } from './supabaseAuth'
import { SiteFooter } from './SiteChrome'
import { ServicesPage } from './ServicesPage'
import { SiteHeader } from './SiteHeader'
import { useScrollReveal } from './useScrollReveal'
import { useSiteContent } from './siteContentContext'
import { useVehicleCatalog } from './useVehicleCatalog'
import './App.css'

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function getAppRoute() {
  const search = new URLSearchParams(window.location.search)
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'

  if (pathname === '/admin/set-password' || isSupabasePasswordSetupCallback) {
    return { type: 'admin-set-password' }
  }

  if (pathname === '/admin/reset-password') return { type: 'admin-reset-password' }

  if (pathname === '/admin/login') return { type: 'admin-login' }

  if (pathname === '/admin') {
    const section = search.get('section')
    return {
      type: 'admin',
      section: ['overview', 'vehicles', 'bookings', 'customers', 'inquiries', 'content'].includes(section)
        ? section
        : 'overview',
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
      initialValues: bookingValuesFromSearch(search),
    }
  }

  if (bookingStep === 'access') {
    return {
      type: 'booking-access',
      initialValues: bookingValuesFromSearch(search),
    }
  }

  return { type: 'home' }
}

function bookingValuesFromSearch(search) {
  const keys = {
    serviceType: 'service',
    vehicle: 'vehicle',
    pickupLocation: 'pickupLocation',
    returnLocation: 'returnLocation',
    pickupDate: 'pickupDate',
    returnDate: 'returnDate',
    bookingId: 'id',
  }
  return Object.fromEntries(
    Object.entries(keys)
      .map(([field, key]) => [field, search.get(key)])
      .filter(([, value]) => value),
  )
}

function App() {
  const [route, setRoute] = useState(getAppRoute)
  const { vehicles, error: catalogError, loading: catalogLoading } = useVehicleCatalog(
    !route.type.startsWith('admin'),
  )
  const { content } = useSiteContent()
  const [selectedVehicle, setSelectedVehicle] = useState('')
  const [pickupLocation, setPickupLocation] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [returnDate, setReturnDate] = useState('')
  const [dateFields, setDateFields] = useState({ pickup: false, return: false })
  const pageRef = useRef(null)
  const [bookingDefaults, setBookingDefaults] = useState(
    () => ['booking', 'booking-auth-check', 'booking-access'].includes(route.type)
      ? route.initialValues
      : {},
  )

  useScrollReveal(pageRef, `${route.type}:${vehicles.length}`)

  useEffect(() => {
    if (route.type !== 'booking-auth-check') return undefined

    let active = true
    apiRequest('/auth/me')
      .then(({ user }) => {
        if (!active) return
        const values = {
          ...route.initialValues,
          fullName: `${user.firstName} ${user.lastName}`,
          email: user.email,
          phone: user.phone,
        }
        setBookingDefaults(values)
        setRoute({ type: 'booking', step: route.step, initialValues: values })
      })
      .catch((error) => {
        if (!active) return
        const accessUrl = new URL(window.location.href)
        accessUrl.searchParams.set('booking', 'access')
        accessUrl.searchParams.delete('id')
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
      if (['booking', 'booking-auth-check', 'booking-access'].includes(nextRoute.type)) {
        setBookingDefaults(nextRoute.initialValues)
      }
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
    const queryFields = {
      vehicle: 'vehicle',
      pickupLocation: 'pickupLocation',
      returnLocation: 'returnLocation',
      pickupDate: 'pickupDate',
      returnDate: 'returnDate',
    }
    for (const [field, key] of Object.entries(queryFields)) {
      if (nextDefaults[field]) nextUrl.searchParams.set(key, nextDefaults[field])
      else nextUrl.searchParams.delete(key)
    }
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

  if (route.type === 'booking-access') {
    return (
      <BookingAccess
        initialMessage={route.initialMessage}
        initialValues={route.initialValues}
        serviceType={route.initialValues.serviceType}
      />
    )
  }

  if (route.type === 'booking-auth-check') return <BookingAuthCheck />

  if (route.type === 'booking') {
    return (
      <BookingFlow
        initialValues={route.initialValues}
        onStepChange={navigateBooking}
        step={route.step}
      />
    )
  }

  if (route.type === 'services') return <ServicesPage />
  if (route.type === 'admin-set-password') return <AdminPasswordSetupPage />
  if (route.type === 'admin-reset-password') return <AdminPasswordResetPage />
  if (route.type === 'admin' || route.type === 'admin-login') {
    return (
      <AdminPortal
        bookingId={route.bookingId}
        loginOnly={route.type === 'admin-login'}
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
            <img className="hero__image" src={content.home.hero.image} alt="" />
            <img className="hero__shadow" src={content.home.hero.shadowImage} alt="" />
          </div>
          <div className="container hero__inner">
            <div className="hero__copy">
              <p className="eyebrow">{content.home.hero.eyebrow}</p>
              <h1>
                <ContentText>{content.home.hero.title}</ContentText>
                <span><ContentText>{content.home.hero.titleAccent}</ContentText></span>
              </h1>
              <p className="hero__description">{content.home.hero.description}</p>
              <div className="hero__actions">
                <a className="button button--primary" href="/?booking=access" onClick={handleBookingLink}>
                  {content.home.hero.primaryCta} <Arrow diagonal />
                </a>
                <a className="text-link" href="/fleet.html">
                  {content.home.hero.secondaryCta} <Arrow />
                </a>
              </div>
              <p className="hero__signature">{content.home.hero.signature}</p>
            </div>
          </div>
        </section>

        <section className="booking-strip" id="booking" aria-label="Start a booking request">
          <div className="container">
            <form className="booking-form" onSubmit={handleSearch}>
              <label className="booking-field">
                <span>{content.home.bookingForm.pickupLocation}</span>
                <input
                  type="text"
                  placeholder={content.home.bookingForm.pickupLocationPlaceholder}
                  aria-label="Pickup location"
                  value={pickupLocation}
                  onChange={(event) => setPickupLocation(event.target.value)}
                />
              </label>
              <label className="booking-field">
                <span>{content.home.bookingForm.pickupDate}</span>
                <input
                  type={dateFields.pickup ? 'date' : 'text'}
                  placeholder={content.home.bookingForm.pickupDatePlaceholder}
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
                <span>{content.home.bookingForm.returnDate}</span>
                <input
                  type={dateFields.return ? 'date' : 'text'}
                  placeholder={content.home.bookingForm.returnDatePlaceholder}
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
                {content.home.bookingForm.submit} <Arrow diagonal />
              </button>
            </form>
          </div>
        </section>

        <div className="trust-strip">
          <div className="container trust-strip__inner">
            {content.home.trustItems.map((item, index) => (
              <p key={`trust-${index}`}><span>{String(index + 1).padStart(2, '0')}</span> {item}</p>
            ))}
          </div>
        </div>

        <section className="section fleet-section" id="fleet">
          <div className="container">
            <div className="section-heading" data-reveal>
              <p className="eyebrow">{content.home.fleet.eyebrow}</p>
              <h2><ContentText>{content.home.fleet.title}</ContentText></h2>
              <p className="section-intro">{content.home.fleet.description}</p>
            </div>
            <div className="vehicle-grid">
              {vehicles.map((vehicle, index) => (
                <article className="vehicle-card" data-reveal key={vehicle.id} style={{ '--reveal-order': index }}>
                  <img className="vehicle-card__image" src={vehicle.image} alt={vehicle.alt} />
                  <div className="vehicle-card__body">
                    <p className="eyebrow">{vehicle.category}</p>
                    <h3>{vehicle.name}</h3>
                    <p className="vehicle-card__details">{vehicle.details}</p>
                    <p className="vehicle-card__note">{vehicle.rate}</p>
                    <p className="vehicle-card__availability">{vehicle.availability}</p>
                    <button
                      className="button button--primary button--small"
                      type="button"
                      disabled={vehicle.availability !== 'Available' || catalogLoading || Boolean(catalogError)}
                      aria-pressed={selectedVehicle === vehicle.name}
                      onClick={() => selectVehicle(vehicle.name)}
                    >
                      {catalogLoading
                        ? 'Checking availability…'
                        : catalogError
                          ? 'Availability unavailable'
                          : vehicle.availability !== 'Available'
                        ? 'Currently unavailable'
                        : selectedVehicle === vehicle.name ? 'Selected' : 'Select vehicle'}
                      <Arrow diagonal />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {catalogLoading && <p className="catalog-error" role="status">Loading the current fleet…</p>}
            {!catalogLoading && !catalogError && vehicles.length === 0 && (
              <p className="catalog-error" role="status">No vehicles are currently listed. Please check back soon.</p>
            )}
            {catalogError && (
              <p className="catalog-error" role="status">
                The live fleet could not be loaded: {catalogError}
              </p>
            )}
            <a className="text-link text-link--orange fleet-link" href="/fleet.html">
              Discover the full fleet <Arrow />
            </a>
          </div>
        </section>

        <section className="section services-section" id="services">
          <div className="container" data-reveal>
            <p className="eyebrow">{content.home.services.eyebrow}</p>
            <h2><ContentText>{content.home.services.title}</ContentText></h2>
            <div className="service-grid">
              {content.home.services.items.map((service, index) => (
              <article className="service-card" key={`home-service-${index}`} style={{ '--reveal-order': index }}>
                <span className="service-card__number">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <a href="/?page=services">
                  {content.home.services.link} <Arrow diagonal />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section steps-section">
          <div className="container" data-reveal>
            <p className="eyebrow">{content.home.steps.eyebrow}</p>
            <h2><ContentText>{content.home.steps.title}</ContentText></h2>
            <div className="steps-grid">
              {content.home.steps.items.map((step, index) => (
                <article className="step-card" key={`home-step-${index}`}>
                  <span className="step-card__number">{String(index + 1).padStart(2, '0')}</span>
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
              src={content.home.difference.image}
              alt={content.home.difference.imageAlt}
            />
            <div className="difference-copy">
              <p className="eyebrow">{content.home.difference.eyebrow}</p>
              <h2><ContentText>{content.home.difference.title}</ContentText></h2>
              <p>{content.home.difference.description}</p>
              <ul>
                {content.home.difference.benefits.map((benefit, index) => (
                  <li key={`difference-${index}`}>{benefit}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="section closing-section">
          <div className="container" data-reveal>
            <p className="eyebrow">{content.home.closing.eyebrow}</p>
            <h2><ContentText>{content.home.closing.title}</ContentText></h2>
            <p>{content.home.closing.description}</p>
            <a className="button button--primary" href="/?booking=access" onClick={handleBookingLink}>
              {content.home.closing.cta} <Arrow diagonal />
            </a>
          </div>
        </section>

        <section className="section faq-section" id="contact">
          <div className="container" data-reveal>
            <p className="eyebrow">{content.home.faq.eyebrow}</p>
            <h2><ContentText>{content.home.faq.title}</ContentText></h2>
            <div className="faq-list">
              {content.home.faq.items.map((question, index) => (
                <details className="faq-item" key={`home-faq-${index}`}>
                  <summary>{question.question}</summary>
                  <p>{question.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  )
}

export default App
