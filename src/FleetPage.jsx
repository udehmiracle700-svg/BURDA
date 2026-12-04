import { useRef, useState } from 'react'
import { SiteFooter, SiteHeader } from './SiteChrome'
import { useScrollReveal } from './useScrollReveal'
import './Subpages.css'

const vehicles = [
  {
    name: 'Executive sedan',
    category: 'EXECUTIVE CLASS',
    group: 'executive',
    details: ['4 passengers', '2 bags', 'Automatic'],
    sampleRate: '$150 / day · sample rate',
    image: '/images/cinematic-executive-sedan.png',
    alt: 'Silver executive sedan in a softly lit studio',
    description: 'A composed choice for airport transfers, business meetings and city travel.',
  },
  {
    name: 'Premium SUV',
    category: 'SUV COLLECTION',
    group: 'suv',
    details: ['6 passengers', '4 bags', 'Automatic'],
    sampleRate: '$220 / day · sample rate',
    image: '/images/feature-suv.jpg',
    alt: 'Black premium SUV in a softly lit studio',
    description: 'Extra room and a confident ride for longer journeys and weekend escapes.',
  },
  {
    name: 'Executive van',
    category: 'GROUP TRAVEL',
    group: 'van',
    details: ['7 passengers', '6 bags', 'Automatic'],
    sampleRate: '$250 / day · sample rate',
    image: '/images/vehicle-van.png',
    alt: 'Silver executive passenger van in a softly lit studio',
    description: 'Comfortable shared travel for families, teams and small groups.',
  },
]

const filters = [
  { label: 'All vehicles', value: 'all' },
  { label: 'Executive cars', value: 'executive' },
  { label: 'SUVs', value: 'suv' },
  { label: 'Vans & groups', value: 'van' },
]

function FleetPage() {
  const [activeFilter, setActiveFilter] = useState('all')
  const pageRef = useRef(null)
  useScrollReveal(pageRef, activeFilter)
  const visibleVehicles = vehicles.filter(
    (vehicle) => activeFilter === 'all' || vehicle.group === activeFilter,
  )

  return (
    <div className="subpage" ref={pageRef}>
      <SiteHeader activePage="fleet" />
      <main>
        <section className="subpage-intro" aria-labelledby="fleet-title">
          <div className="subpage-width" data-reveal>
            <p className="subpage-eyebrow">THE BURDA COLLECTION</p>
            <h1 id="fleet-title">A class of your own.</h1>
            <p className="subpage-intro__copy">
              Find your balance of presence, comfort and space. Choose a vehicle to start
              planning your next journey.
            </p>
          </div>
        </section>

        <section className="fleet-catalog" aria-label="Browse the vehicle collection">
          <div className="subpage-width">
            <div className="fleet-filter-panel" data-reveal>
              <div className="fleet-filters" aria-label="Filter vehicles">
                {filters.map((filter) => (
                  <button
                    className={activeFilter === filter.value ? 'is-active' : ''}
                    type="button"
                    aria-pressed={activeFilter === filter.value}
                    key={filter.value}
                    onClick={() => setActiveFilter(filter.value)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
              <p className="fleet-disclaimer">
                DESIGN PREVIEW · Vehicles and USD daily rates are illustrative. Availability is
                confirmed by the BURDA team.
              </p>
              <p className="fleet-count" aria-live="polite">
                Showing {activeFilter === 'all' ? 'all vehicles' : filters.find((filter) => filter.value === activeFilter)?.label.toLowerCase()}
              </p>
            </div>

            <div className="subpage-vehicle-grid">
              {visibleVehicles.map((vehicle, index) => (
                <article
                  className="subpage-vehicle-card"
                  data-reveal
                  key={vehicle.name}
                  style={{ '--reveal-order': index }}
                >
                  <img className="subpage-vehicle-card__image" src={vehicle.image} alt={vehicle.alt} />
                  <div className="subpage-vehicle-card__body">
                    <p className="subpage-eyebrow">{vehicle.category}</p>
                    <h2>{vehicle.name}</h2>
                    <p className="subpage-vehicle-card__description">{vehicle.description}</p>
                    <ul className="subpage-vehicle-card__details">
                      {vehicle.details.map((detail) => <li key={detail}>{detail}</li>)}
                    </ul>
                    <p className="subpage-vehicle-card__rate">{vehicle.sampleRate}</p>
                    <a className="subpage-button subpage-button--primary" href="/contact.html">
                      Select vehicle <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="fleet-help" aria-labelledby="fleet-help-title">
          <div className="subpage-width" data-reveal>
            <p className="subpage-eyebrow">THE RIGHT FIT FOR YOUR JOURNEY</p>
            <h2 id="fleet-help-title">Not sure what to choose?</h2>
            <p className="fleet-help__copy">
              Tell us where you’re going, how many people are travelling and what matters most.
              We’ll help you find the right fit.
            </p>
            <ul className="fleet-help__benefits">
              <li>Comfort, thoughtfully selected</li>
              <li>Flexible journey planning</li>
              <li>Clear availability confirmation</li>
            </ul>
            <a className="subpage-button subpage-button--primary" href="/contact.html">
              Ask the BURDA team <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

export default FleetPage
