import { useRef, useState } from 'react'
import { SiteFooter, SiteHeader } from './SiteChrome'
import { ContentText } from './ContentText'
import { useScrollReveal } from './useScrollReveal'
import { useSiteContent } from './siteContentContext'
import { useVehicleCatalog } from './useVehicleCatalog'
import './Subpages.css'

const filters = [
  { label: 'All vehicles', value: 'all' },
  { label: 'Executive cars', value: 'executive' },
  { label: 'SUVs', value: 'suv' },
  { label: 'Vans & groups', value: 'van' },
]

function FleetPage() {
  const [activeFilter, setActiveFilter] = useState('all')
  const { vehicles, error: catalogError, loading: catalogLoading } = useVehicleCatalog()
  const { content } = useSiteContent()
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
            <p className="subpage-eyebrow">{content.fleet.intro.eyebrow}</p>
            <h1 id="fleet-title"><ContentText>{content.fleet.intro.title}</ContentText></h1>
            <p className="subpage-intro__copy">{content.fleet.intro.description}</p>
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
                {content.fleet.rateNote}
              </p>
              {catalogError && (
                <p className="fleet-disclaimer" role="status">
                  The live fleet could not be loaded: {catalogError}
                </p>
              )}
              {catalogLoading && <p className="fleet-disclaimer" role="status">Loading the current fleet…</p>}
              {!catalogLoading && !catalogError && visibleVehicles.length === 0 && (
                <p className="fleet-disclaimer" role="status">No vehicles are currently listed in this category.</p>
              )}
              <p className="fleet-count" aria-live="polite">
                Showing {visibleVehicles.length} {activeFilter === 'all'
                  ? 'vehicles'
                  : filters.find((filter) => filter.value === activeFilter)?.label.toLowerCase()}
              </p>
            </div>

            <div className="subpage-vehicle-grid">
              {visibleVehicles.map((vehicle, index) => (
                <article
                  className="subpage-vehicle-card"
                  data-reveal
                  key={vehicle.id}
                  style={{ '--reveal-order': index }}
                >
                  <img className="subpage-vehicle-card__image" src={vehicle.image} alt={vehicle.alt} />
                  <div className="subpage-vehicle-card__body">
                    <p className="subpage-eyebrow">{vehicle.category}</p>
                    <h2>{vehicle.name}</h2>
                    <p className="subpage-vehicle-card__description">{vehicle.description}</p>
                    <ul className="subpage-vehicle-card__details">
                      {vehicle.details.split('/').map((detail) => <li key={detail.trim()}>{detail.trim()}</li>)}
                    </ul>
                    <p className="subpage-vehicle-card__rate">{vehicle.rate}</p>
                    {vehicle.availability === 'Available' && !catalogLoading && !catalogError ? (
                      <a className="subpage-button subpage-button--primary" href={`/?booking=access&vehicle=${encodeURIComponent(vehicle.name)}`}>
                        Request this vehicle <span aria-hidden="true">↗</span>
                      </a>
                    ) : (
                      <span className="subpage-vehicle-card__unavailable">
                        {catalogLoading
                          ? 'Checking availability…'
                          : catalogError
                            ? 'Availability unavailable'
                            : vehicle.availability}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="fleet-help" aria-labelledby="fleet-help-title">
          <div className="subpage-width" data-reveal>
            <p className="subpage-eyebrow">{content.fleet.help.eyebrow}</p>
            <h2 id="fleet-help-title">{content.fleet.help.title}</h2>
            <p className="fleet-help__copy">{content.fleet.help.description}</p>
            <ul className="fleet-help__benefits">
              {content.fleet.help.benefits.map((benefit, index) => (
                <li key={`fleet-benefit-${index}`}>{benefit}</li>
              ))}
            </ul>
            <a className="subpage-button subpage-button--primary" href="/contact.html">
              {content.fleet.help.cta} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

export default FleetPage
