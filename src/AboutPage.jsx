import { useRef } from 'react'
import { SiteFooter, SiteHeader } from './SiteChrome'
import { useScrollReveal } from './useScrollReveal'
import './Subpages.css'

const principles = [
  {
    number: '01',
    title: 'Care comes first',
    description: 'Thoughtful preparation, attention to your needs and respect for every journey.',
  },
  {
    number: '02',
    title: 'Clarity matters',
    description: 'Straightforward communication, considered quotations and clear next steps.',
  },
  {
    number: '03',
    title: 'People make it personal',
    description: 'A real team focused on helping you move with confidence.',
  },
]

const teamRoles = [
  {
    number: '01',
    title: 'Journey planning',
    description: 'Understanding the route, timing and details that make a trip feel effortless.',
  },
  {
    number: '02',
    title: 'Fleet coordination',
    description: 'Matching each request with the right vehicle and confirmed availability.',
  },
  {
    number: '03',
    title: 'Guest support',
    description: 'Keeping communication clear from your first question to the final mile.',
  },
]

function AboutPage() {
  const pageRef = useRef(null)
  useScrollReveal(pageRef)

  return (
    <div className="subpage" ref={pageRef}>
      <SiteHeader activePage="about" />
      <main>
        <section className="subpage-intro about-intro" aria-labelledby="about-title">
          <div className="subpage-width" data-reveal>
            <p className="subpage-eyebrow">CONFIDENCE IN EVERY MILE</p>
            <h1 id="about-title">Built around the journey.<br />Driven by people.</h1>
            <p className="subpage-intro__copy">
              BURDA Car Rentals &amp; Logistics brings a thoughtful approach to the way people
              and businesses move.
            </p>
          </div>
        </section>

        <section className="about-philosophy" aria-labelledby="philosophy-title">
          <div className="subpage-width about-philosophy__layout" data-reveal>
            <img
              className="about-philosophy__image"
              src="/images/feature-suv.jpg"
              alt="A BURDA vehicle ready for a considered, comfortable journey"
            />
            <div className="about-philosophy__copy">
              <p className="subpage-eyebrow">OUR PHILOSOPHY</p>
              <h2 id="philosophy-title">Better journeys<br />start with better care.</h2>
              <p>
                A vehicle gets you from one place to another. A considered service changes how
                you feel along the way.
              </p>
              <p className="about-philosophy__muted">
                Our ambition is to make travel feel composed, personal and dependable — whether
                it’s an everyday rental, an important arrival or a complex business itinerary.
              </p>
            </div>
          </div>
        </section>

        <section className="about-principles" aria-labelledby="principles-title">
          <div className="subpage-width">
            <p className="subpage-eyebrow">THE STANDARD WE WORK TOWARDS</p>
            <h2 id="principles-title">Not just the destination.<br />The details.</h2>
            <div className="about-principle-grid">
              {principles.map((principle, index) => (
                <article
                  className="about-principle"
                  data-reveal
                  key={principle.number}
                  style={{ '--reveal-order': index }}
                >
                  <span className="about-principle__number">{principle.number}</span>
                  <h3>{principle.title}</h3>
                  <p>{principle.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-team" aria-labelledby="team-title">
          <div className="subpage-width">
            <p className="subpage-eyebrow">THE PEOPLE BEHIND THE PROMISE</p>
            <h2 id="team-title">A team for every detail.</h2>
            <p className="about-team__intro">
              Every journey is supported by people who keep the details in view.
            </p>
            <div className="about-team-grid">
              {teamRoles.map((role, index) => (
                <article
                  className="about-team-card"
                  data-reveal
                  key={role.number}
                  style={{ '--reveal-order': index }}
                >
                  <img
                    className="about-team-card__image"
                    src={`/images/team-${role.number}.png`}
                    alt={`Portrait representing the ${role.title.toLowerCase()} team`}
                    loading="lazy"
                  />
                  <div className="about-team-card__content">
                    <span className="about-team-card__number">{role.number}</span>
                    <h3>{role.title}</h3>
                    <p>{role.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-cta">
          <div className="subpage-width" data-reveal>
            <p className="subpage-eyebrow">LET’S MOVE FORWARD</p>
            <h2>Ride safe. Ride BURDA.</h2>
            <p>Experience a more considered way to travel.</p>
            <a className="subpage-button subpage-button--primary" href="/?booking=access">
              Plan your next journey <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

export default AboutPage
