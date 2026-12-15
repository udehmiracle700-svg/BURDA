import { useRef, useState, type FormEvent } from "react";
import { useScrollReveal } from "./useScrollReveal";
import { SiteFooter } from "./SiteChrome";
import { ContentText } from "./ContentText";
import { useSiteContent } from "./siteContentContext";
import "./Contact.css";

function Brand({ logo }: { logo: string }) {
  return (
    <a className="brand" href="/#home" aria-label="BURDA home">
      <img className="brand__logo" src={logo} alt="" />
    </a>
  );
}

function App() {
  const siteRef = useRef<HTMLDivElement>(null);
  const { content } = useSiteContent();
  const [menuOpen, setMenuOpen] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useScrollReveal(siteRef);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          inquiryType: formData.get("inquiryType"),
          message: formData.get("message"),
          privacyConsent: formData.get("privacyConsent") === "on",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your inquiry could not be sent.");

      setFormMessage(`Your inquiry ${result.inquiry.id} has been received.`);
      form.reset();
    } catch (error) {
      setFormMessage(error instanceof Error ? error.message : "Your inquiry could not be sent.");
    } finally {
      setSubmitting(false);
    }
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div id="top" className="site-shell" ref={siteRef}>
      <header className="site-header">
        <div className="header-inner">
          <Brand logo={content.global.logo} />
          <button
            className={`menu-toggle${menuOpen ? " menu-toggle--open" : ""}`}
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
          <nav
            className={`primary-navigation${menuOpen ? " primary-navigation--open" : ""}`}
            id="primary-navigation"
            aria-label="Main navigation"
          >
            <a href="/#home" onClick={closeMenu}>{content.global.navigation.home}</a>
            <a href="/?page=services" onClick={closeMenu}>{content.global.navigation.services}</a>
            <a href="/fleet.html" onClick={closeMenu}>{content.global.navigation.fleet}</a>
            <a href="/about.html" onClick={closeMenu}>{content.global.navigation.about}</a>
            <a className="primary-navigation__mobile-only" href="/?booking=access" onClick={closeMenu}>{content.global.navigation.booking}</a>
            <a className="navigation-contact" href="#contact" aria-current="page" onClick={closeMenu}>{content.global.navigation.contact}</a>
          </nav>
          <a className="button header-cta" href="/?booking=access">{content.global.bookingCta} <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <main>
        <section className="intro" aria-labelledby="intro-title">
          <div className="intro-inner">
            <p className="eyebrow">{content.contact.intro.eyebrow}</p>
            <h1 id="intro-title"><ContentText>{content.contact.intro.title}</ContentText></h1>
            <p className="intro-copy">{content.contact.intro.description}</p>
          </div>
        </section>

        <section className="contact-section" id="contact" aria-labelledby="help-title">
          <div className="contact-grid">
            <div className="contact-info" id="help" data-reveal>
              <h2 id="help-title">{content.contact.help.title}</h2>
              <div className="reason-list">
                {content.contact.help.reasons.map((reason, index) => (
                  <article className="reason" key={`contact-reason-${index}`}>
                    <h3>{reason.title}</h3>
                    <p>{reason.description}</p>
                  </article>
                ))}
              </div>
              {(content.contact.details.email || content.contact.details.phone || content.contact.details.address) && (
                <address className="contact-direct-details">
                  {content.contact.details.email && (
                    <a href={`mailto:${content.contact.details.email}`}>{content.contact.details.email}</a>
                  )}
                  {content.contact.details.phone && (
                    <a href={`tel:${content.contact.details.phone}`}>{content.contact.details.phone}</a>
                  )}
                  {content.contact.details.address && <span>{content.contact.details.address}</span>}
                </address>
              )}
            </div>

            <form className="inquiry-card" onSubmit={handleSubmit} data-reveal>
              <h2>{content.contact.form.title}</h2>

              <label htmlFor="full-name">{content.contact.form.nameLabel} <span aria-hidden="true">*</span></label>
              <input id="full-name" name="name" type="text" autoComplete="name" placeholder={content.contact.form.namePlaceholder} required />

              <label htmlFor="email">{content.contact.form.emailLabel} <span aria-hidden="true">*</span></label>
              <input id="email" name="email" type="email" autoComplete="email" placeholder={content.contact.form.emailPlaceholder} required />

              <label htmlFor="phone">{content.contact.form.phoneLabel}</label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder={content.contact.form.phonePlaceholder} />

              <label htmlFor="inquiry-type">{content.contact.form.typeLabel}</label>
              <select id="inquiry-type" name="inquiryType" defaultValue="" required>
                <option value="" disabled>{content.contact.form.typePlaceholder}</option>
                <option value="reservation">Reservation</option>
                <option value="business">Business & logistics</option>
                <option value="existing">Existing journey</option>
                <option value="other">Something else</option>
              </select>

              <label htmlFor="message">{content.contact.form.messageLabel} <span aria-hidden="true">*</span></label>
              <textarea id="message" name="message" placeholder={content.contact.form.messagePlaceholder} required />

              <label className="privacy-consent" htmlFor="privacy-consent">
                <input id="privacy-consent" name="privacyConsent" required type="checkbox" />
                {content.contact.form.consent}
              </label>
              <button className="button submit-button" disabled={submitting} type="submit">
                {submitting ? "Sending…" : content.contact.form.submit} <span aria-hidden="true">↗</span>
              </button>
              <p className="form-feedback" aria-live="polite" role={formMessage ? "status" : undefined}>
                {formMessage}
              </p>
            </form>
          </div>
        </section>

        <section className="clarity-section" id="clarity" aria-labelledby="clarity-title">
          <div className="clarity-inner" data-reveal>
            <p className="eyebrow">{content.contact.faq.eyebrow}</p>
            <h2 id="clarity-title">{content.contact.faq.title}</h2>
            <div className="faq-list">
              {content.contact.faq.items.map((item, index) => (
                <article className="faq-item" key={`contact-faq-${index}`}>
                  <h3>{item.question}</h3>
                  <p>{item.answer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

export default App;
