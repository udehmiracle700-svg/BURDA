import { useEffect, useRef, useState } from 'react'
import { SiteHeader } from './SiteHeader'
import { ContentText } from './ContentText'
import { useScrollReveal } from './useScrollReveal'
import { useSiteContent } from './siteContentContext'
import { SiteFooter } from './SiteChrome'
import './ServicesPage.css'

const serviceTypes = [
  'Car rental',
  'Airport transfer',
  'Chauffeur service',
  'Corporate travel',
  'Events & group travel',
  'Logistics solutions',
]

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function CorporateInquiryModal({ onClose, copy }) {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage('')
    setSuccessMessage('')
    const form = event.currentTarget
    const formData = new FormData(form)

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          inquiryType: 'Corporate travel',
          message: formData.get('message'),
          privacyConsent: formData.get('privacyConsent') === 'on',
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Your inquiry could not be sent.')
      setSuccessMessage(`Your inquiry ${result.inquiry.id} has been received.`)
      form.reset()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Your inquiry could not be sent.')
    } finally {
      setSubmitting(false)
    }
  }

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
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2 id="inquiry-preview-title">{copy.title}</h2>
        <p id="inquiry-preview-description">{copy.description}</p>
        <form className="inquiry-preview__form" onSubmit={handleSubmit}>
          <label>
            {copy.nameLabel}
            <input autoComplete="name" maxLength="120" name="name" required />
          </label>
          <label>
            {copy.emailLabel}
            <input autoComplete="email" maxLength="254" name="email" required type="email" />
          </label>
          <label>
            {copy.messageLabel}
            <textarea maxLength="4000" name="message" required rows="4" />
          </label>
          <label className="inquiry-preview__consent">
            <input name="privacyConsent" required type="checkbox" />
            {copy.consent}
          </label>
          {errorMessage && <p className="inquiry-preview__error" role="alert">{errorMessage}</p>}
          {successMessage && <p className="inquiry-preview__success" role="status">{successMessage}</p>}
          <div className="inquiry-preview__actions">
            <button className="button button--primary" disabled={submitting} type="submit">
              {submitting ? 'Sending…' : copy.submit} <Arrow diagonal />
            </button>
            <button className="inquiry-preview__close" onClick={onClose} type="button">Close</button>
          </div>
        </form>
      </section>
    </div>
  )
}

export function ServicesPage() {
  const [inquiryOpen, setInquiryOpen] = useState(false)
  const { content } = useSiteContent()
  const pageRef = useRef(null)
  useScrollReveal(pageRef)

  return (
    <div className="services-page" ref={pageRef}>
      <SiteHeader active="Services" />
      <main>
        <section className="container services-hero" data-reveal>
          <p className="eyebrow">{content.services.hero.eyebrow}</p>
          <h1><ContentText>{content.services.hero.title}</ContentText><br /><span>{content.services.hero.titleAccent}</span></h1>
          <p className="services-hero__intro">{content.services.hero.description}</p>
        </section>

        <section className="services-catalog" id="services">
          <div className="container">
            <div className="services-page-grid">
              {content.services.items.map((service, index) => (
                <article
                  className="services-page-card"
                  data-reveal
                  id={`service-${index + 1}`}
                  key={`service-${index}`}
                  style={{ '--reveal-order': index }}
                >
                  <div className="services-page-card__top">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                  </div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <div className="services-page-card__footer">
                    <span>{service.detail}</span>
                    <a href={`/?booking=access&service=${encodeURIComponent(serviceTypes[index])}`}>
                      {content.services.itemCta} <Arrow diagonal />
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
              src={content.services.business.image}
              alt={content.services.business.imageAlt}
            />
          </div>
          <div className="services-business__copy" data-reveal>
            <p className="eyebrow">{content.services.business.eyebrow}</p>
            <h2><ContentText>{content.services.business.title}</ContentText></h2>
            <p>{content.services.business.description}</p>
            <button className="button button--primary" onClick={() => setInquiryOpen(true)} type="button">
              {content.services.business.cta} <Arrow diagonal />
            </button>
          </div>
        </section>

        <section className="services-process">
          <div className="container">
            <div className="services-section-heading">
              <div data-reveal>
                <p className="eyebrow">{content.services.process.eyebrow}</p>
                <h2><ContentText>{content.services.process.title}</ContentText></h2>
              </div>
            </div>
            <div className="services-process-grid">
              {content.services.process.items.map((step, index) => (
                <article
                  className="services-process-card"
                  data-reveal
                  key={`process-${index}`}
                  style={{ '--reveal-order': index }}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="services-closing">
          <div className="container" data-reveal>
            <p className="eyebrow">{content.services.closing.eyebrow}</p>
            <h2><ContentText>{content.services.closing.title}</ContentText></h2>
            <p>{content.services.closing.description}</p>
            <a className="button button--primary" href="/?booking=access">
              {content.services.closing.cta} <Arrow diagonal />
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
      {inquiryOpen && (
        <CorporateInquiryModal
          copy={content.services.inquiry}
          onClose={() => setInquiryOpen(false)}
        />
      )}
    </div>
  )
}
