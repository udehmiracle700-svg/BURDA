import { useEffect, useRef, useState } from 'react'
import { SiteHeader } from './SiteHeader'
import { useScrollReveal } from './useScrollReveal'
import './ServicesPage.css'

const services = [
  {
    number: '01',
    id: 'car-rentals',
    title: 'Car rentals',
    description: 'Freedom for the way you travel. Choose an executive car, SUV or group vehicle around your itinerary.',
    detail: 'Daily & extended journeys',
    serviceType: 'Car rental',
  },
  {
    number: '02',
    id: 'airport-transfers',
    title: 'Airport transfers',
    description: 'Arrivals without the rush. Plan your airport pickup and onward journey in one clear request.',
    detail: 'Airport pickups & drop-offs',
    serviceType: 'Airport transfer',
  },
  {
    number: '03',
    id: 'chauffeur-service',
    title: 'Chauffeur service',
    description: 'Stay focused on what matters. Let a professional driver take care of the journey.',
    detail: 'Business & personal travel',
    serviceType: 'Chauffeur service',
  },
  {
    number: '04',
    id: 'corporate-travel',
    title: 'Corporate travel',
    description: 'Thoughtful movement for busy teams. Coordinate individual trips and recurring travel needs.',
    detail: 'Teams & organisations',
    serviceType: 'Corporate travel',
  },
  {
    number: '05',
    id: 'events-group-travel',
    title: 'Events & group travel',
    description: 'Make every arrival feel organised. Plan transport for special occasions and shared experiences.',
    detail: 'Occasions & group itineraries',
    serviceType: 'Events & group travel',
  },
  {
    number: '06',
    id: 'logistics-solutions',
    title: 'Logistics solutions',
    description: 'Practical coordination for your business. Tell us what needs to move and where it needs to go.',
    detail: 'Tailored transport requests',
    serviceType: 'Logistics solutions',
  },
]

const processSteps = [
  {
    number: '01',
    title: 'Share your itinerary',
    description: 'Tell us your dates, route, passenger count and service needs.',
  },
  {
    number: '02',
    title: 'Review your quotation',
    description: 'The team reviews availability and prepares a tailored response.',
  },
  {
    number: '03',
    title: 'Confirm the details',
    description: 'Finalise your arrangements before your journey begins.',
  },
]

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function InquiryPreview({ onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="inquiry-preview-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section
        className="inquiry-preview"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inquiry-preview-title"
        aria-describedby="inquiry-preview-description"
      >
        <p className="eyebrow">DESIGN PREVIEW</p>
        <h2 id="inquiry-preview-title">Thanks for exploring BURDA.</h2>
        <p id="inquiry-preview-description">
          This preview shows the inquiry experience. No message has been sent. A live contact service still needs to be connected.
        </p>
        <button className="button button--primary" onClick={onClose} type="button">
          Close preview <Arrow />
        </button>
      </section>
    </div>
  )
}

export function ServicesPage() {
  const [inquiryOpen, setInquiryOpen] = useState(false)
  const pageRef = useRef(null)
  useScrollReveal(pageRef)

  return (
    <div className="services-page" ref={pageRef}>
      <SiteHeader active="Services" />
      <main>
        <section className="container services-hero" data-reveal>
          <p className="eyebrow">PURPOSEFUL TRAVEL. EXCEPTIONAL SERVICE.</p>
          <h1>Every journey.<br /><span>Considered.</span></h1>
          <p className="services-hero__intro">
            From your everyday plans to your most important arrivals, BURDA brings comfort and clarity to the way you move.
          </p>
        </section>

        <section className="services-catalog" id="services">
          <div className="container">
            <div className="services-page-grid">
              {services.map((service, index) => (
                <article
                  className="services-page-card"
                  data-reveal
                  id={service.id}
                  key={service.id}
                  style={{ '--reveal-order': index }}
                >
                  <div className="services-page-card__top">
                    <span>{service.number}</span>
                  </div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <div className="services-page-card__footer">
                    <span>{service.detail}</span>
                    <a href={`/?booking=access&service=${encodeURIComponent(service.serviceType)}`}>
                      Plan this journey <Arrow diagonal />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="container services-business">
          <div className="services-business__image" data-reveal>
            <img
              src="/images/executive-group-transport.png"
              alt="Silver executive passenger van for group transport"
            />
          </div>
          <div className="services-business__copy" data-reveal>
            <p className="eyebrow">YOUR BUSINESS. IN MOTION.</p>
            <h2>A smarter way<br />to move your team.</h2>
            <p>
              One-off meetings, visiting partners or ongoing travel needs. Share your requirements and build a transport plan that works for your business.
            </p>
            <button className="button button--primary" onClick={() => setInquiryOpen(true)} type="button">
              Discuss corporate travel <Arrow diagonal />
            </button>
          </div>
        </section>

        <section className="services-process">
          <div className="container">
            <div className="services-section-heading">
              <div data-reveal>
                <p className="eyebrow">TAILORED, NOT COMPLICATED.</p>
                <h2>Tell us the plan.<br />We’ll help you move.</h2>
              </div>
            </div>
            <div className="services-process-grid">
              {processSteps.map((step, index) => (
                <article
                  className="services-process-card"
                  data-reveal
                  key={step.number}
                  style={{ '--reveal-order': index }}
                >
                  <span>{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="services-closing">
          <div className="container" data-reveal>
            <p className="eyebrow">WHATEVER THE OCCASION</p>
            <h2>Let’s get you there.</h2>
            <p>Your next journey deserves a little more consideration.</p>
            <a className="button button--primary" href="/?booking=access">
              Start a booking <Arrow diagonal />
            </a>
            <span className="services-closing__note">Design preview · No live reservation or payment</span>
          </div>
        </section>
      </main>

      <footer className="site-footer services-page__footer">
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
            <a href="/?admin=overview">Operations preview · demo</a>
          </nav>
          <p className="copyright">© BURDA Car Rentals &amp; Logistics. All rights reserved.</p>
        </div>
      </footer>
      {inquiryOpen && <InquiryPreview onClose={() => setInquiryOpen(false)} />}
    </div>
  )
}
