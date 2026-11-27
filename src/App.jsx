import { useEffect, useState } from 'react'
import './App.css'

const vehicles = [
  {
    name: 'Executive sedan',
    category: 'EXECUTIVE CLASS',
    details: '4 passengers  /  2 bags  /  Auto',
    image: '/images/sedan.jpg',
    alt: 'Silver executive sedan in a softly lit studio',
  },
  {
    name: 'Premium SUV',
    category: 'SUV COLLECTION',
    details: '6 passengers  /  4 bags  /  Auto',
    image: '/images/suv.jpg',
    alt: 'Black premium SUV in a softly lit studio',
  },
  {
    name: 'Executive van',
    category: 'GROUP TRAVEL',
    details: '7 passengers  /  6 bags  /  Auto',
    image: '/images/van.jpg',
    alt: 'Silver executive passenger van in a softly lit studio',
  },
]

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
  return (
    <a className={`brand${footer ? ' brand--footer' : ''}`} href="#home" aria-label="BURDA home">
      <svg className="brand__car" viewBox="0 0 96 30" aria-hidden="true">
        <path d="M7 23h7l5-9c2-4 5-6 10-7l20-3c5-1 9 1 13 5l8 9h12l5 4v3h-5a6 6 0 0 0-12 0H29a6 6 0 0 0-12 0H7v-2Z" />
        <path d="m22 13 30-4c4 0 7 2 10 6H19m22-9 1 8m16-6-2 6" />
        <circle cx="23" cy="25" r="3" />
        <circle cx="76" cy="25" r="3" />
      </svg>
      <span className="brand__name">BURDA</span>
      <span className="brand__tagline">Executive Car Hire</span>
    </a>
  )
}

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [selectedVehicle, setSelectedVehicle] = useState('')
  const [searchMessage, setSearchMessage] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [returnDate, setReturnDate] = useState('')
  const [dateFields, setDateFields] = useState({ pickup: false, return: false })

  useEffect(() => {
    const revealItems = document.querySelectorAll('[data-reveal]')

    if (!('IntersectionObserver' in window)) {
      revealItems.forEach((item) => item.classList.add('is-visible'))
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.14 },
    )

    revealItems.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  const closeMenu = () => setMenuOpen(false)

  const handleSearch = (event) => {
    event.preventDefault()
    setSearchMessage(
      selectedVehicle
        ? `${selectedVehicle} selected. Share your journey details to request a booking.`
        : 'Choose the vehicle that suits your journey below.',
    )
    document.querySelector('#fleet')?.scrollIntoView({ behavior: 'smooth' })
  }

  const selectVehicle = (name) => {
    setSelectedVehicle(name)
    setSearchMessage(`${name} selected. Add your journey details to request a booking.`)
    document.querySelector('#booking')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <header className="site-header">
        <div className="container site-header__inner">
          <Brand />
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
          <nav className={`navigation${menuOpen ? ' navigation--open' : ''}`} aria-label="Main navigation">
            <a className="navigation__active" href="#home" onClick={closeMenu}>Home</a>
            <a href="#services" onClick={closeMenu}>Services</a>
            <a href="#fleet" onClick={closeMenu}>Fleet</a>
            <a href="#about" onClick={closeMenu}>About us</a>
            <a href="/contact.html" onClick={closeMenu}>Contact</a>
          </nav>
          <a className="button button--primary header-booking" href="#booking">
            Book a vehicle <Arrow diagonal />
          </a>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero__art" aria-hidden="true">
            <img src="/images/hero-car.jpg" alt="" />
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
                <a className="button button--primary" href="#booking">
                  Book your ride <Arrow diagonal />
                </a>
                <a className="text-link" href="#fleet">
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
                  onChange={() => setSearchMessage('')}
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
            {searchMessage && <p className="booking-message" aria-live="polite">{searchMessage}</p>}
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
                    <p className="vehicle-card__note">Illustrative vehicle · quote on request</p>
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
            <a className="text-link text-link--orange fleet-link" href="#booking">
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
                  <a href="#booking">Explore service <Arrow diagonal /></a>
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
            <a className="button button--primary" href="#booking">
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
            <a href="#home">Home</a>
            <a href="#services">Services</a>
            <a href="#fleet">Fleet</a>
            <a href="#about">About us</a>
            <a href="#booking">Booking</a>
            <a href="/contact.html">Contact</a>
          </nav>
          <p className="copyright">© BURDA Car Rentals &amp; Logistics. All rights reserved.</p>
        </div>
      </footer>
    </>
  )
}

export default App
