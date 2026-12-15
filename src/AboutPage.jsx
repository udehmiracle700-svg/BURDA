import { useRef } from 'react'
import { SiteFooter, SiteHeader } from './SiteChrome'
import { ContentText } from './ContentText'
import { useScrollReveal } from './useScrollReveal'
import { useSiteContent } from './siteContentContext'
import './Subpages.css'

function AboutPage() {
  const pageRef = useRef(null)
  const { content } = useSiteContent()
  useScrollReveal(pageRef)

  return (
    <div className="subpage" ref={pageRef}>
      <SiteHeader activePage="about" />
      <main>
        <section className="subpage-intro about-intro" aria-labelledby="about-title">
          <div className="subpage-width" data-reveal>
            <p className="subpage-eyebrow">{content.about.intro.eyebrow}</p>
            <h1 id="about-title"><ContentText>{content.about.intro.title}</ContentText></h1>
            <p className="subpage-intro__copy">{content.about.intro.description}</p>
          </div>
        </section>

        <section className="about-philosophy" aria-labelledby="philosophy-title">
          <div className="subpage-width about-philosophy__layout" data-reveal>
            <img
              className="about-philosophy__image"
              src={content.about.philosophy.image}
              alt={content.about.philosophy.imageAlt}
            />
            <div className="about-philosophy__copy">
              <p className="subpage-eyebrow">{content.about.philosophy.eyebrow}</p>
              <h2 id="philosophy-title"><ContentText>{content.about.philosophy.title}</ContentText></h2>
              <p>{content.about.philosophy.description}</p>
              <p className="about-philosophy__muted">{content.about.philosophy.detail}</p>
            </div>
          </div>
        </section>

        <section className="about-principles" aria-labelledby="principles-title">
          <div className="subpage-width">
            <p className="subpage-eyebrow">{content.about.principles.eyebrow}</p>
            <h2 id="principles-title"><ContentText>{content.about.principles.title}</ContentText></h2>
            <div className="about-principle-grid">
              {content.about.principles.items.map((principle, index) => (
                <article
                  className="about-principle"
                  data-reveal
                  key={`principle-${index}`}
                  style={{ '--reveal-order': index }}
                >
                  <span className="about-principle__number">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{principle.title}</h3>
                  <p>{principle.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-team" aria-labelledby="team-title">
          <div className="subpage-width">
            <p className="subpage-eyebrow">{content.about.team.eyebrow}</p>
            <h2 id="team-title">{content.about.team.title}</h2>
            <p className="about-team__intro">{content.about.team.description}</p>
            <div className="about-team-grid">
              {content.about.team.items.map((role, index) => (
                <article
                  className="about-team-card"
                  data-reveal
                  key={`team-${index}`}
                  style={{ '--reveal-order': index }}
                >
                  <img
                    className="about-team-card__image"
                    src={role.image}
                    alt={role.imageAlt}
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
            <p className="subpage-eyebrow">{content.about.closing.eyebrow}</p>
            <h2><ContentText>{content.about.closing.title}</ContentText></h2>
            <p>{content.about.closing.description}</p>
            <a className="subpage-button subpage-button--primary" href="/?booking=access">
              {content.about.closing.cta} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

export default AboutPage
