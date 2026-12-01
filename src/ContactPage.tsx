import { useEffect, useRef, useState, type FormEvent } from "react";
import "./Contact.css";

const contactReasons = [
  {
    title: "Reservations",
    description: "For vehicle choices, dates and journey requests.",
  },
  {
    title: "Business & logistics",
    description: "For corporate travel, group itineraries and logistics support.",
  },
  {
    title: "Existing journeys",
    description: "For changes or questions about an arranged journey.",
  },
];

const questions = [
  {
    question: "Can I request a custom itinerary?",
    answer:
      "Yes. Include your route, passenger count, dates and any special requirements in your inquiry.",
  },
  {
    question: "Is a booking request a confirmed reservation?",
    answer:
      "No. The team must confirm availability and share the final quotation before your arrangements are final.",
  },
];

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <a className={`brand${footer ? " brand--footer" : ""}`} href="/#home" aria-label="BURDA home">
      <img
        className={`brand__logo${footer ? " brand__logo--screen" : ""}`}
        src={footer ? "/images/burda-logo-footer.png" : "/images/burda-logo-header.png"}
        alt=""
      />
    </a>
  );
}

function App() {
  const siteRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [formMessage, setFormMessage] = useState("");

  useEffect(() => {
    const site = siteRef.current;
    if (!site) return;

    const revealTargets = site.querySelectorAll<HTMLElement>("[data-reveal]");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealTargets.forEach((target) => target.classList.add("is-visible"));
      return;
    }

    site.classList.add("has-scroll-reveal");
    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );

    revealTargets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      site.classList.remove("has-scroll-reveal");
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage("Design preview — your inquiry has not been sent.");
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div id="top" className="site-shell" ref={siteRef}>
      <header className="site-header">
        <div className="header-inner">
          <Brand />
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
            <a href="/#home" onClick={closeMenu}>Home</a>
            <a href="/?page=services" onClick={closeMenu}>Services</a>
            <a href="/fleet.html" onClick={closeMenu}>Fleet</a>
            <a href="/about.html" onClick={closeMenu}>About us</a>
            <a className="primary-navigation__mobile-only" href="/?booking=vehicle" onClick={closeMenu}>Booking</a>
            <a className="navigation-contact" href="#contact" aria-current="page" onClick={closeMenu}>Contact</a>
          </nav>
          <a className="button header-cta" href="/?booking=vehicle">Book a vehicle <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <main>
        <section className="intro" aria-labelledby="intro-title">
          <div className="intro-inner">
            <p className="eyebrow">Let’s talk about your next journey</p>
            <h1 id="intro-title">A better journey<br className="desktop-break" /> starts with a hello.</h1>
            <p className="intro-copy">
              Questions, special requests or a business itinerary? Tell us what you have in mind.
            </p>
          </div>
        </section>

        <section className="contact-section" id="contact" aria-labelledby="help-title">
          <div className="contact-grid">
            <div className="contact-info" id="help" data-reveal>
              <h2 id="help-title">We’re here to help.</h2>
              <div className="reason-list">
                {contactReasons.map((reason) => (
                  <article className="reason" key={reason.title}>
                    <h3>{reason.title}</h3>
                    <p>{reason.description}</p>
                  </article>
                ))}
              </div>
              <p className="pending-details">
                Contact details pending
                <span>Add BURDA’s approved phone number, email, office address and opening hours here.</span>
              </p>
            </div>

            <form className="inquiry-card" onSubmit={handleSubmit} data-reveal>
              <h2>Tell us how we can help.</h2>

              <label htmlFor="full-name">Full name <span aria-hidden="true">*</span></label>
              <input id="full-name" name="name" type="text" autoComplete="name" placeholder="Enter your full name" required />

              <label htmlFor="email">Email address <span aria-hidden="true">*</span></label>
              <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />

              <label htmlFor="phone">Phone number</label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="Include your country code" />

              <label htmlFor="inquiry-type">Inquiry type</label>
              <select id="inquiry-type" name="inquiryType" defaultValue="">
                <option value="" disabled>Choose a topic</option>
                <option value="reservation">Reservation</option>
                <option value="business">Business & logistics</option>
                <option value="existing">Existing journey</option>
                <option value="other">Something else</option>
              </select>

              <label htmlFor="message">Your message <span aria-hidden="true">*</span></label>
              <textarea id="message" name="message" placeholder="Tell us about your journey..." required />

              <p className="privacy-note">
                By sending an inquiry, you agree to be contacted about your request. Please read our privacy policy.
              </p>
              <button className="button submit-button" type="submit">Send inquiry <span aria-hidden="true">↗</span></button>
              <p className="preview-note" aria-live="polite">
                {formMessage || "Design preview — messages are not sent."}
              </p>
            </form>
          </div>
        </section>

        <section className="clarity-section" id="clarity" aria-labelledby="clarity-title">
          <div className="clarity-inner" data-reveal>
            <p className="eyebrow">A little more clarity</p>
            <h2 id="clarity-title">Before you reach out.</h2>
            <div className="faq-list">
              {questions.map((item) => (
                <article className="faq-item" key={item.question}>
                  <h3>{item.question}</h3>
                  <p>{item.answer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <Brand footer />
          <p className="footer-tagline">Ride safe. Ride BURDA.</p>
          <nav className="footer-navigation" aria-label="Footer navigation">
            <a href="/#home">Home</a>
            <a href="/?page=services">Services</a>
            <a href="/fleet.html">Fleet</a>
            <a href="/about.html">About us</a>
            <a href="/?booking=vehicle">Booking</a>
            <a href="#contact">Contact</a>
          </nav>
          <p className="copyright">© BURDA Car Rentals &amp; Logistics. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
